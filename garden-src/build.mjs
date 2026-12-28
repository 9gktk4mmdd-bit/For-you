import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'garden');
fs.mkdirSync(outDir, { recursive: true });

const engine = fs.readFileSync(path.join(here, 'engine.js'), 'utf8');
const template = fs.readFileSync(path.join(here, 'template.html'), 'utf8');

const scenes = [
  {
    name: 'sunflower',
    title: 'для тебя: подсолнух',
    desc: 'Процедурный ASCII-подсолнух из случайных английских букв: стебель, листья и корзинка вырастают из семени, во внешнем кольце середины — крупные латинские буквы, во внутреннем кружке — русские, а на ветру цветок рассыпается в золотую пыль.',
    aria: 'Процедурный подсолнух из случайных английских букв: он вырастает из семени, раскрывает золотую корзинку, где во внешнем кольце крупные латинские буквы, а во внутреннем кружке русские, качается на ветру и рассыпается в пыль.'
  },
  {
    name: 'lotus',
    title: 'для тебя: лотос',
    desc: 'Процедурный ASCII-лотос на тёмной воде: бутон поднимается, лепестки из случайных английских букв раскрываются кругами, золотая сердцевина с русскими буквами распускается вместе с цветком, листья плывут, а затем всё превращается в светящуюся пыль.',
    aria: 'Процедурный лотос из случайных английских букв на тёмной воде: бутон поднимается и раскрывается, золотая сердцевина с русскими буквами распускается вместе с цветком, листья плывут, затем цветок рассыпается в пыль.'
  },
  {
    name: 'lavender',
    title: 'для тебя: лаванда',
    desc: 'Процедурное ASCII-поле лаванды: стебли вырастают волной, фиолетовые колоски раскрываются один за другим и качаются под ветром.',
    aria: 'Процедурное поле лаванды из английских букв: стебли вырастают волной, раскрываются сиреневые колоски и качаются на ветру.'
  },
  {
    name: 'tulip',
    title: 'для тебя: тюльпаны',
    desc: 'Процедурный ASCII-букет тюльпанов: пять стеблей с широкими листьями, чашечки цветков раскрываются, качаются и рассыпаются в тёплую пыль.',
    aria: 'Процедурный букет тюльпанов из английских букв: пять цветков вырастают, раскрывают чашечки, качаются на ветру и рассыпаются в пыль.'
  }
];

for (const s of scenes) {
  const scenePath = path.join(here, s.name + '.js');
  if (!fs.existsSync(scenePath)) { console.log('skip (missing scene):', s.name); continue; }
  const scene = fs.readFileSync(scenePath, 'utf8');
  const script = engine.replace('/*__SCENE__*/', () => scene);
  const html = template
    .replaceAll('[[TITLE]]', s.title)
    .replaceAll('[[DESC]]', s.desc)
    .replaceAll('[[ARIA]]', s.aria)
    .replace('[[SCRIPT]]', () => script);
  fs.writeFileSync(path.join(outDir, s.name + '.html'), html);
  console.log('built', 'garden/' + s.name + '.html', (html.length / 1024).toFixed(1) + ' KB');
}
