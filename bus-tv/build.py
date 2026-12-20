"""Build from the adjacent bus directory using Android SDK 35, JDK and esbuild."""
import json
import os
import re
import secrets
import shutil
import subprocess
import tempfile
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

root = Path(__file__).resolve().parent
cache = root / '.sdk'
sdk = Path(os.environ.get('ANDROID_HOME', cache))
tools = cache / 'android-15' if sdk == cache else sdk / 'build-tools/35.0.0'
platform = (cache / 'android-35' if sdk == cache else sdk / 'platforms/android-35') / 'android.jar'
jdk = Path(os.environ.get('JAVA_HOME', r'C:\Program Files\Huawei\DevEco Studio\jbr'))
env = dict(os.environ, JAVA_HOME=str(jdk))
esbuild = os.environ.get('ESBUILD') or shutil.which('esbuild')
if not esbuild:
    raise SystemExit('Set ESBUILD to the esbuild executable.')
def run(*args):
    subprocess.run(list(map(str,args)), env=env, check=True)

def transpile(source):
    return subprocess.run([esbuild,'--target=chrome63','--charset=utf8','--log-level=error'],
                          input=source.encode('utf8'),stdout=subprocess.PIPE,check=True).stdout

work = root / '.work'
work.mkdir(exist_ok=True)
out = root / 'dist'
out.mkdir(exist_ok=True)
keys = root / '.keys'
keys.mkdir(exist_ok=True)
key = keys / 'testing.p12'
password = keys / 'password'
if not key.exists():
    password.write_text(secrets.token_hex(24))
    run(jdk/'bin/keytool', '-genkeypair','-keystore',key,'-storepass:file',password,'-alias','bus','-keyalg','RSA','-keysize','2048','-validity','9000','-dname','CN=Yunwan Bus Home Test')
with tempfile.TemporaryDirectory(dir=work) as tmp:
    base = Path(tmp)
    assets = base / 'assets'
    assets.mkdir()
    quiz_dir = root.parent/'bus'/'quiz-voice'
    quiz_files = {line['file'] for line in json.loads((quiz_dir/'lines.json').read_text(encoding='utf8'))}
    for name in quiz_files | {'quiz-reward.wav'}:
        clip = quiz_dir/name
        shutil.copyfile(clip, assets/clip.name)
    voice_dir = root / 'voice'
    clips = json.loads((voice_dir/'manifest.json').read_text(encoding='utf8'))
    for clip in clips.values():
        source_dir = root.parent/'bus' if clip.get('passenger') else voice_dir
        shutil.copyfile(source_dir/clip['name'], assets/clip['name'])
    (assets/'clips.js').write_text('const tvClips='+json.dumps({k:v['name'] for k,v in clips.items()},ensure_ascii=False),encoding='utf8')
    for kind in ['tyre','engine','brake','motor']:
        clip = 'fault-'+kind+'.wav'
        shutil.copyfile(root.parent/'bus'/clip,assets/clip)
    shutil.copyfile(root.parent/'bus'/'rider-buses.webp',assets/'rider-buses.webp')
    for script in ['remote.js','voice.js','tv.js']:
        (assets/script).write_bytes(transpile((root/script).read_text(encoding='utf-8-sig')))
    for src in (root.parent/'bus').iterdir():
        if src.suffix not in {'.html','.js','.css','.svg','.txt'}:
            continue
        dest = assets/src.name
        if src.suffix == '.html':
            html = src.read_text(encoding='utf-8-sig')
            # The highway scene has its own arrow-key handler. The TV focus
            # navigator would otherwise intercept steering and acceleration.
            scripts = ['tv.js'] if src.name == 'driver.html' else ['tv.js','remote.js']
            if src.name in ('city.html','driver.html'):
                # Legacy scenes still embed their game code in the HTML.
                inline = src.stem + '-scene.js'
                def externalize(match):
                    (assets/inline).write_bytes(transpile(match.group(1)))
                    return f'<script src="{inline}"></script>'
                html, count = re.subn(r'<script>(.*?)</script>',externalize,html,flags=re.S)
                if count != 1:
                    raise ValueError('Review inline scripts in '+src.name)
            if src.name == 'river.html':
                scripts.extend(['clips.js','voice.js'])
                html = html.replace('</style>', (root/'driving.css').read_text(encoding='utf8')+'\n</style>')
                html = re.sub(r' <button class="switch" id="subtraction"[^<]+</button>', '', html)
                html = re.sub(r'<div id="boardingView"[^>]*>.*?</div>', '', html)
                html = '\n'.join(line for line in html.split('\n') if '#boardingView' not in line)
            html = html.replace('<script', ''.join(f'<script src="{script}"></script>' for script in scripts)+'<script',1)
            dest.write_text(html,encoding='utf8')
        elif src.suffix == '.js' and src.name != 'three.min.js':
            source = src.read_text(encoding='utf-8-sig')
            if src.name == 'announcer.js':
                changes = {
                    'const synth = window.speechSynthesis': 'const synth = createTvVoice(audioContext)',
                    'if (!synth || !window.SpeechSynthesisUtterance) return': '',
                    "if(ctx.state!=='running'||!synth||!window.SpeechSynthesisUtterance)return": "if(ctx.state!=='running')return",
                    'new SpeechSynthesisUtterance(text)': '({text})',
                    "new SpeechSynthesisUtterance(card+'，到账'+amount+'元。')": "({text:card+'，到账'+amount+'元。'})"
                }
            elif src.name == 'quiz.js':
                changes = {"'quiz-voice/'+quizClips[text]": "quizClips[text]", "quiz-voice/quiz-reward.wav":"quiz-reward.wav"}
            elif src.name == 'model.js':
                changes = {'new T.BoxGeometry(w,h,d,6,6,6)': 'new T.BoxGeometry(w,h,d,3,3,3)'}
            elif src.name == 'district.js':
                changes = {'new T.SphereGeometry(1,12,8)': 'new T.SphereGeometry(1,9,6)'}
            elif src.name == 'river.js':
                # Strip the desktop-only picture-in-picture renderer from the TV asset.
                source, count = re.subn(
                    r'^const entryCamera=[^\n]+\nfunction drawBoardingView\(bus\)\{.*?^\}\n',
                    '', source, flags=re.MULTILINE | re.DOTALL)
                if count != 1:
                    raise ValueError('Review the desktop boarding camera before building the TV edition')
                start = source.index("const subtraction=$('subtraction')")
                end = source.index('let ctx,osc,gain', start)
                source = source[:start] + source[end:]
                start = source.index("$('sound').onclick=async")
                end = source.index('let depotView=', start)
                source = source[:start] + (root/'sound.js').read_text(encoding='utf8') + '\n' + source[end:]
                changes = {
                    'b.g.visible=!player||mode<2': 'b.g.visible=player?mode<2:!mode||explorer||depotView||b.g.position.distanceToSquared(camera.position)<150*150',
                    'function updateUI(){': "function updateUI(){document.body.classList.toggle('tvManual',Boolean(mode&&!auto))",
                    "const dt=paused||$('dispatch').open": "const dt=paused||$('tvMenu')?.open||$('dispatch').open",
                    '\n drawBoardingView(bus)\n': '\n',
                    '2450000/(innerWidth': 'tvPixelBudget()/(innerWidth',
                    "mat===solid&&Math.max(w,h,d)<32?Math.floor(x/120)+','+Math.floor(z/120):''": "tvSceneryCell(x,y,z,w,h,d,geo,mat)",
                    'for(const {mesh,bounds} of sceneryTiles)mesh.visible=viewVolume.intersectsBox(bounds)': 'tvUpdateScenery(viewVolume,camera.position,sceneryTiles);tvShowWaitingPassengers(camera.position,allStops)',
                    'Object.assign(station,{people,exiting,platform:g})': 'tvGroupWaitingPassengers(station,g,people,exiting);Object.assign(station,{people,exiting,platform:g})',
                    'const bus=buses.find(b=>b.last===s&&b.hold)': 'const bus=buses.find(b=>b.last===s&&b.hold);s.boarding=!!bus',
                    'sceneryTiles.push({mesh,bounds:bounds.expandByScalar(18)})': 'sceneryTiles.push({mesh,bounds,range:tvCellRange(tile)})',
                    'new T.DodecahedronGeometry(1)': 'new T.IcosahedronGeometry(1)',
                    'function bake(){': 'function bake(){ tvMergeStaticDetails(batches,scene);',
                    'mesh.frustumCulled=false': 'mesh.frustumCulled=false;mesh.matrixAutoUpdate=false',
                    'if(mode===1||mode===2)mini(bus)': 'if((mode===1||mode===2)&&tvMapDue())mini(bus)',
                    'field(p)*.55+field(2.2*p)*.27+field(p*4.7)*.12+field(p*9.)*.06': 'field(p)*.68+field(2.2*p)*.32',
                    'W 加速 · S 刹车 · A / D 调整车位': '长按 ↑ 加速 · ↓ 刹车 · ← → 调整车位 · 返回键退出手动驾驶',
                    'antialias:true': 'antialias:false',
                    'renderer.shadowMap.enabled=true': 'renderer.shadowMap.enabled=false',
                    'const reflect=createWaterPass(renderer,scene,camera,[asphalt,water,pavement])': '',
                    'reflect(simTime,!!mode||!!explorer,rain.visible,[...groundMeshes,cabin,rain,snow,beacon])': '',
                    'drawFrame(dt,Math.min(.1,elapsed))': 'drawFrame(dt,Math.min(.1,elapsed));tvFrameCounter()',
                }
            elif src.name == 'lighting.js':
                changes = {'if(!renderer.capabilities.isWebGL2)return direct':'return direct'}
            else:
                changes = {}
            for old, new in changes.items():
                if source.count(old) != 1:
                    raise ValueError(f'TV adaptation needs updating: {src.name}: {old}')
                source = source.replace(old,new)
            dest.write_bytes(transpile(source))
        else:
            shutil.copyfile(src,dest)
    classes = base/'classes'
    classes.mkdir()
    run(jdk/'bin/javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',platform,'-d',classes,root/'BusActivity.java')
    run(tools/'d8.bat','--min-api','21','--lib',platform,'--output',base,*classes.rglob('*.class'))
    archive = base/'package.apk'
    run(tools/'aapt.exe','package','-f','-M',root/'AndroidManifest.xml','-S',root/'res','-I',platform,'-A',assets,'-F',archive)
    with zipfile.ZipFile(archive,'a') as z:
        z.write(base/'classes.dex','classes.dex')
    aligned = base/'aligned.apk'
    run(tools/'zipalign','-f','4',archive,aligned)
    manifest = ET.parse(root / 'AndroidManifest.xml').getroot()
    version = manifest.attrib['{http://schemas.android.com/apk/res/android}versionName']
    result = base / f'YunwanBus-TV-{version}.apk'
    run(tools/'apksigner.bat','sign','--ks',key,'--ks-pass','file:'+str(password),'--v4-signing-enabled','false','--out',result,aligned)
    run(tools/'apksigner.bat','verify','--verbose',result)
    run(tools/'zipalign','-c','4',result)
    shutil.copyfile(result,out/result.name)
    print(out/result.name)


