import asyncio,sys,json; sys.path.insert(0,'/home/claude/work'); from play import *
# cm.py page-script.js out.png
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
        pg=await b.new_page(viewport={'width':1800,'height':1800}); pg.on('pageerror',lambda e:print('ERR',str(e)[:500])); pg.on('console',lambda m:print('>',m.text[:300]) if 'GL Driver' not in m.text else 0)
        await pg.goto('http://127.0.0.1:8123/work/mo.html'); await pg.wait_for_function('window.ok',timeout=40000)
        r=await pg.evaluate(open(sys.argv[1]).read()); 
        if isinstance(r,dict) and 'file' in r: open(r['file'],'w').write(r['data']); r=r.get('info')
        print(json.dumps(r)[:6000]); await pg.locator('canvas').screenshot(path=sys.argv[2]); await b.close()
asyncio.run(main())
