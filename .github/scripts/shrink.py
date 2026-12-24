"""Prepares the gallery after an edit in Pages CMS.
1. Joins the files in content/gallery/ (one per design) into content/gallery.json, which the page reads. Newest first.
2. Makes light copies of uploaded pictures in assets/light/, listed in content/light.json. Uploads are never changed."""
import glob, hashlib, json, os, re
from PIL import Image, ImageOps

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


def join():
    files = glob.glob('content/gallery/*.json')
    dated = [f for f in files if re.match(r'\d{14}-', os.path.basename(f))]        # added in Pages CMS
    items = []
    for path in sorted(dated, reverse=True) + sorted(set(files) - set(dated)):
        try:
            item = read(path, {})
            if item.get('picture'):
                items.append(item)
        except Exception as e:
            print(f'::warning::Could not read {path}: {e}')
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
    old, new = read(LIST, {}), {}
    root = os.path.realpath('assets') + os.sep
    for item in join():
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
