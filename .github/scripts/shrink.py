"""Prepares the gallery after an edit in Pages CMS.
0. Splits each batch in content/many/ into one file per design in content/gallery/.
1. Joins the files in content/gallery/ into content/gallery.json, which the page reads. Newest first.
   Video links without a picture get their cover from covers.py.
2. Makes light copies of uploaded pictures in assets/light/, listed in content/light.json. Uploads are never changed."""
import glob, hashlib, json, os, re, time
from PIL import Image, ImageOps
import covers

Image.MAX_IMAGE_PIXELS = None
OUT, LIST = 'assets/light', 'content/light.json'
READY = re.compile(r'^assets/gallery/.*_\d+x\d+\.webp$')           # these already have their small copy


def read(path, empty):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return empty


def save(path, data):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
        f.write('\n')


def title_from(path, kind):
    name = os.path.splitext(os.path.basename(path))[0]
    words = re.sub(r'[^\w]+|_+', ' ', name).strip()
    # names made by phones and apps say nothing, so use the type of work instead
    if not re.search(r'[^\W\d]{2}', words) or re.match(r'(img|dsc|dscn|pxl|vid|image|photo|picture|file|screenshot|whatsapp|untitled|received|fb img)\b[\d\s]*(image|\d|wa\d|$)', words, re.I):
        return kind or 'Design'
    return words[0].upper() + words[1:]


def split(seen):
    for path in sorted(glob.glob('content/many/*.json')):
        try:
            batch = read(path, {})
            stamp = re.match(r'\d{14}', os.path.basename(path))
            stamp = stamp.group() if stamp else time.strftime('%Y%m%d%H%M%S', time.gmtime())
            pictures = [p for p in batch.get('pictures') or [] if isinstance(p, str) and p.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
            items = [{'title': title_from(p, batch.get('kind')), 'picture': p} for p in pictures]
            for link in dict.fromkeys(re.findall(r'https?://[^\s,<>"]+', str(batch.get('links') or ''))):
                found = covers.look_up(link, seen)
                items.append({'title': found and found['title'] or batch.get('kind') or 'Video', 'link': link})
            if not items:
                print(f'::warning::No pictures or links in {path}')
                continue
            for i, item in enumerate(items):
                item['kind'] = batch.get('kind')
                if batch.get('client'):
                    item['client'] = batch['client']
                slug = re.sub(r'[^a-z0-9]+', '-', item['title'].lower()).strip('-')[:60] or 'design'
                name = f'content/gallery/{stamp}-{999 - i}-{slug}.json'          # counts down: the first picture shows first
                if not os.path.exists(name):
                    save(name, item)
            os.remove(path)
            print(f'split {path} into {len(items)} designs')
        except Exception as e:
            print(f'::warning::Could not split {path}: {e}')


def join(seen):
    files = glob.glob('content/gallery/*.json')
    dated = [f for f in files if re.match(r'\d{14}-', os.path.basename(f))]        # added in Pages CMS
    items, used = [], set()
    for path in sorted(dated, reverse=True) + sorted(set(files) - set(dated)):
        try:
            item = read(path, {})
            link = str(item.get('link') or '').strip()
            used.add(link)
            if covers.known(link) and (not item.get('picture') or covers.SHARE.match(link)):
                found = covers.look_up(link, seen)
                if found:                                            # his own picture always wins over the automatic one
                    item = {**item, 'picture': item.get('picture') or found['picture'], 'link': found['link']}
            if item.get('picture'):
                items.append(item)
        except Exception as e:
            print(f'::warning::Could not read {path}: {e}')
    covers.clean(used, seen)
    if items != read('content/gallery.json', None):
        save('content/gallery.json', items)
    return items


def shrink(src, key):
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert('RGBA')            # turns phone photos the right way up
    page = Image.new('RGBA', im.size, 'white')
    page.alpha_composite(im)
    im = page.convert('RGB')
    im.thumbnail((1500, 1500), Image.LANCZOS)
    small = im.copy()
    small.thumbnail((440, 900), Image.LANCZOS)
    stem = re.sub(r'[^a-z0-9]+', '-', os.path.splitext(os.path.basename(src))[0].lower()).strip('-')[:50] or 'picture'
    full = f'{OUT}/{stem}-{key}.webp'
    im.save(full, quality=80, method=5)
    small.save(full[:-5] + '-s.webp', quality=74, method=5)
    return {'full': full, 'small': full[:-5] + '-s.webp', 'r': round(im.width / im.height, 4), 'key': key}


def main():
    os.makedirs(OUT, exist_ok=True)
    seen = read(covers.LIST, {})
    before = json.dumps(seen)
    split(seen)
    old, new = read(LIST, {}), {}
    root = os.path.realpath('assets') + os.sep
    items = join(seen)
    if json.dumps(seen) != before:
        save(covers.LIST, seen)
    for item in items:
        src = str(item.get('picture') or '').lstrip('/')
        if not src or src in new or READY.match(src) or not os.path.realpath(src).startswith(root):
            continue
        try:
            with open(src, 'rb') as f:
                key = hashlib.sha256(f.read()).hexdigest()[:10]
            was = old.get(src)
            if was and was['key'] == key and os.path.exists(was['full']) and os.path.exists(was['small']):
                new[src] = was
            else:
                new[src] = shrink(src, key)
                print('made light copies of', src)
        except Exception as e:                                       # one bad file must not stop the others
            print(f'::warning::Could not shrink {src}: {e}')
    keep = {v[k] for v in new.values() for k in ('full', 'small')}
    for name in os.listdir(OUT):
        if name.endswith('.webp') and f'{OUT}/{name}' not in keep:
            os.remove(f'{OUT}/{name}')
    if new != old or not os.path.exists(LIST):
        save(LIST, new)


if __name__ == '__main__':
    main()
