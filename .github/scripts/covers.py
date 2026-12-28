"""Gets the cover and title of a video from its link (YouTube, Instagram, Vimeo). Free, no keys.
Covers are kept in assets/covers/ because Instagram's own picture addresses stop working after some days."""
import html, io, json, os, re, time, urllib.parse, urllib.request
from PIL import Image

FOLDER, LIST = 'assets/covers', 'content/covers.json'
YOUTUBE = re.compile(r'^https?://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|(shorts)/|embed/|live/)|youtu\.be/)([\w-]{11})')
INSTAGRAM = re.compile(r'^https?://(?:www\.|m\.)?instagram\.com/(?:[\w.]+/)?(reel|reels|p|tv)/([\w-]{5,40})')
SHARE = re.compile(r'^https?://(?:www\.)?instagram\.com/share/(?:reel/|p/)?[\w-]+')
VIMEO = re.compile(r'^https?://(?:www\.|player\.)?vimeo\.com/(?:video/)?(\d+)(?:/(\w+))?')
started = time.monotonic()


def known(link):
    return any(p.match(link or '') for p in (YOUTUBE, INSTAGRAM, SHARE, VIMEO))


def get(url):
    if time.monotonic() - started > 420:
        raise TimeoutError('no time left, the next update will try again')
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; gallery-cover/1.0)', 'Accept-Language': 'en'})
    for last in (False, True):
        try:
            with urllib.request.urlopen(request, timeout=15) as r:
                return r.read(15_000_000), r.geturl()
        except urllib.error.HTTPError as e:
            if last or e.code in (400, 401, 403, 404):
                raise
        except OSError:
            if last:
                raise
        time.sleep(3)


def picture(url, shape=None):
    im = Image.open(io.BytesIO(get(url)[0])).convert('RGB')
    if shape:                                                        # cuts off the black bars YouTube adds
        w, h = im.size
        nw, nh = min(w, round(h * shape)), min(h, round(w / shape))
        im = im.crop(((w - nw) // 2, (h - nh) // 2, (w + nw) // 2, (h + nh) // 2))
    return im


def tidy(text):
    text = ' '.join((text or '').split())
    return text if len(text) <= 70 else text[:70].rsplit(' ', 1)[0] + '…'


def youtube(m):
    short, code = m.groups()
    im = None
    for name in (['oardefault'] if short else []) + ['maxresdefault', 'hq720', 'sddefault', 'hqdefault']:
        try:
            im = picture(f'https://i.ytimg.com/vi/{code}/{name}.jpg', 9/16 if short else 16/9)
            break
        except urllib.error.HTTPError:
            continue
    if im is None:
        raise ValueError('YouTube has no cover for this video')
    try:
        title = json.loads(get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(f'https://www.youtube.com/watch?v={code}'))[0])['title']
    except Exception:
        title = ''
    return f'youtube-{code}', im, title, f'https://www.youtube.com/shorts/{code}' if short else f'https://www.youtube.com/watch?v={code}'


def instagram(link):
    if SHARE.match(link):
        link = get(link)[1]                                          # a share link leads to the real one
    m = INSTAGRAM.match(link)
    if not m:
        raise ValueError('Instagram did not open this link')
    code, page = m[2], 'p' if m[1] == 'p' else 'reel'
    try:
        im = picture(f'https://www.instagram.com/p/{code}/media/?size=l')
    except Exception:
        text = get(f'https://www.instagram.com/{page}/{code}/embed/')[0].decode('utf-8', 'replace')
        tag = re.search(r'<img[^>]*class="EmbeddedMediaImage"[^>]*>', text)
        src = tag and re.search(r'src="(https://[^"]+)"', tag[0])
        if not src:
            raise ValueError('no cover. The post may be private or deleted, or Instagram said no')
        im = picture(html.unescape(src[1]))
    title = ''
    try:
        text = get(f'https://www.instagram.com/{page}/{code}/')[0].decode('utf-8', 'replace')
        og = re.search(r'property="og:title" content="([^"]*)"', text)
        words = re.search(r'on Instagram: "(.*)', html.unescape(og[1]), re.S) if og else None
        lines = [x.strip(' "') for x in words[1].splitlines()] if words else []
        title = next((x for x in lines if re.search(r'\w', x) and not x.startswith('#')), '')
    except Exception:
        pass
    return f'instagram-{code}', im, title, f'https://www.instagram.com/{page}/{code}/'


def vimeo(m):
    link = f'https://vimeo.com/{m[1]}' + (f'/{m[2]}' if m[2] else '')
    d = json.loads(get('https://vimeo.com/api/oembed.json?width=1280&url=' + urllib.parse.quote(link))[0])
    return f'vimeo-{m[1]}', picture(d['thumbnail_url']), d.get('title'), link


def look_up(link, seen):
    """seen = what content/covers.json already holds. Returns {picture, title, link}, or None."""
    link = (link or '').strip()
    if not known(link):
        return None
    was = seen.get(link)
    if was and os.path.exists(was['picture']):
        return was
    try:
        y, v = YOUTUBE.match(link), VIMEO.match(link)
        name, im, title, real = youtube(y) if y else vimeo(v) if v else instagram(link)
        os.makedirs(FOLDER, exist_ok=True)
        path = f'{FOLDER}/{name}.jpg'
        im.save(path, quality=88)
        seen[link] = {'picture': path, 'title': tidy(title), 'link': real}
        print('got the cover for', link)
        return seen[link]
    except Exception as e:
        print(f'::warning::No cover for {link}: {e}')
        return None


def clean(used, seen):
    """Forgets covers that no design uses any more."""
    for link in [k for k in seen if k not in used]:
        del seen[link]
    keep = {v['picture'] for v in seen.values()}
    if os.path.isdir(FOLDER):
        for name in os.listdir(FOLDER):
            if name.endswith('.jpg') and f'{FOLDER}/{name}' not in keep:
                os.remove(f'{FOLDER}/{name}')
