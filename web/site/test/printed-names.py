"""Write test/printed-names.json: the words around "komando" that the command line and the apps print.

The pages quote these words as the programs show them, in lower case, so test/product-names.test.mjs lets them stand
in prose and fails when a quote of them gets a capital. The list is read from the programs' sources, never typed:

    python3 test/printed-names.py --cli DIR --cli-ref v0.33.1 --apps DIR --apps-ref COMMIT

--cli is a copy of sgnd/komando at the release the site names (its internal/ and cmd/ folders), --apps a copy of
the komando-apps repository. Run it again when the site moves to a new release, and commit the JSON it writes.

From each string literal in the Go sources (tests left out), each string literal in the Swift sources, and each key
and value of the String Catalogs, it takes every "komando" that is a name in prose (not a command: no subcommand or
flag after it, not part of a path, file or address), with up to two words before and after it in the same string,
cut at a placeholder (%s, %@, \\(...), {name}) or a line break. A window of the name alone is left out. The same
windows around the apps' own capital Komando go to capital_windows, so a quote of those is not taken for a fault.
"""
import argparse
import json
import os
import re

SUBCOMMANDS = ('agent audit cache cluster completion config copy credential database doctor export group guide host '
               'import list login logout policy queue registry schema site snippet ssh-gate status storage test update '
               'version vpn').split()
COMMAND = re.compile(r'^(\s+(--?\w|<\w|\[\w)|\s+(' + '|'.join(SUBCOMMANDS) + r')(?![\w-]))')
NAME = re.compile(r'(?<![\w./\\@:#$=~-])komando(?![\w/\\@=_-]|\.\w|:\S)')
# the apps print their own name, Komando, beside the command line's komando
CAPITAL = re.compile(r'(?<![\w./\\@:#$=~-])Komando(?![\w/\\@=_-]|\.\w|:\S)')
PLACEHOLDER = re.compile(r'%(\d+\$)?[-+# 0-9.]*[a-zA-Z@]|\\\(.*?\)|\{\w+\}|\\n|\n')
GO_STRING = re.compile(r'"((?:[^"\\\n]|\\.)*)"|`([^`]*)`')
SWIFT_STRING = re.compile(r'"((?:[^"\\\n]|\\.)*)"')
SKIP_DIRS = {'.git', '.claude', '.build', 'build', 'DerivedData', 'node_modules', 'testdata', 'Tests'}


def literals(root, ext, pattern):
    for d, dirs, files in os.walk(root):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
        for f in sorted(files):
            if f.endswith(ext) and not f.endswith('_test.go'):
                text = open(os.path.join(d, f), encoding='utf-8').read()
                for m in pattern.finditer(text):
                    yield next(g for g in m.groups() if g is not None) if any(m.groups()) else ''


def catalog_strings(root):
    for d, dirs, files in os.walk(root):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
        for f in sorted(files):
            if f.endswith('.xcstrings'):
                data = json.load(open(os.path.join(d, f), encoding='utf-8'))
                for key, entry in data.get('strings', {}).items():
                    yield key
                    for loc in entry.get('localizations', {}).values():
                        value = loc.get('stringUnit', {}).get('value')
                        if value:
                            yield value


def windows(s, name=NAME, word='komando'):
    for piece in PLACEHOLDER.split(s):
        if not piece or word not in piece:
            continue
        for m in name.finditer(piece):
            if COMMAND.match(piece[m.end():m.end() + 40]):
                continue
            # up to two words on each side, as the string has them; the window ends where a sentence does
            head = re.search(r'(?:\S+\s+){0,2}$', piece[:m.start()])
            tail = re.match(r'\S*(?:\s+\S+){0,2}', piece[m.end():])
            text = piece[head.start():m.end() + tail.end()]
            cut = re.search(word + r'\S*?[.;!?](\s|$)', text)
            if cut:
                text = text[:cut.end()]
            text = text.strip().strip('.,;:?!()[]"\'').strip()
            if name.sub('', text).strip(' .,;:?!()[]"\'') == '':
                continue
            yield text


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--cli', required=True)
    a.add_argument('--cli-ref', required=True)
    a.add_argument('--apps', required=True)
    a.add_argument('--apps-ref', required=True)
    a.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'printed-names.json'))
    o = a.parse_args()
    strings = [s.replace('\\"', '"') for s in literals(o.cli, '.go', GO_STRING)]
    strings += [s.replace('\\"', '"') for s in literals(o.apps, '.swift', SWIFT_STRING)]
    strings += list(catalog_strings(o.apps))
    found = {w for s in strings for w in windows(s)}
    capital = {w for s in strings for w in windows(s, CAPITAL, 'Komando')}
    out = {
        'made_by': 'test/printed-names.py: run it again at a new release and commit the result',
        'cli': f'sgnd/komando {o.cli_ref}',
        'apps': f'komando-apps {o.apps_ref}',
        'windows': sorted(found, key=lambda w: (w.lower(), w)),
        'capital_windows': sorted(capital, key=lambda w: (w.lower(), w)),
    }
    with open(o.out, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(found), 'windows written to', o.out)


if __name__ == '__main__':
    main()
