// Código de barras: câmera, leitura no aparelho e busca do produto no Open Food Facts (dados abertos, ODbL).
import { S } from './store.js';

/** Número do código num quadro de vídeo ou foto, ou null. */
let nativo, zx;
export async function ler(fonte, w, h) {
  if (nativo === undefined) { nativo = null; try { if (window.BarcodeDetector && (await window.BarcodeDetector.getSupportedFormats()).includes('ean_13')) nativo = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch {} }
  if (nativo) { const r = await nativo.detect(fonte).catch(() => []); if (r[0]) return r[0].rawValue; }
  const { lerCodigo } = await (zx ||= import('../vendor/barras.js'));
  const k = Math.min(1, 960 / w), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  c.width = w * k; c.height = h * k; x.drawImage(fonte, 0, 0, c.width, c.height);
  return lerCodigo(x.getImageData(0, 0, c.width, c.height));
}
const num = (v) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null; };

/** Devolve um alimento por 100 g. `falta` diz que a pessoa precisa completar pelo rótulo. */
export async function produto(cod) {
  const meu = S.alimentos.find((a) => a.cod === cod);
  if (meu) return meu;
  if (!navigator.onLine) throw new Error('Sem internet para buscar o produto. Dá para cadastrar pelo rótulo.');
  let r;
  try { r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cod)}?fields=product_name,product_name_pt,brands,nutriments,serving_quantity`, { signal: AbortSignal.timeout(12000) }); }
  catch { throw new Error('Não consegui buscar o produto agora. Dá para cadastrar pelo rótulo.'); }
  if (r.status === 404) return { cod, nome: '', falta: 1 };
  if (!r.ok) throw new Error('A base de produtos não respondeu. Tente de novo ou cadastre pelo rótulo.');
  const j = await r.json(), p = j.product;
  if (!p || j.status === 0) return { cod, nome: '', falta: 1 };
  const n = p.nutriments || {}, marca = String(p.brands || '').split(',')[0].trim(), base = String(p.product_name_pt || p.product_name || '').trim();
  const nome = (base && marca && !base.toLowerCase().includes(marca.toLowerCase()) ? `${base} ${marca}` : base || marca).slice(0, 80);
  const kj = num(n.energy_100g), a = { cod, nome, kcal: num(n['energy-kcal_100g']) ?? (kj == null ? null : Math.round(kj / 4.184)), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), g: num(n.fat_100g), porcao: num(p.serving_quantity) || null, proprio: 1, fonte: 'Open Food Facts' };
  if (!nome || [a.kcal, a.p, a.c, a.g].some((v) => v == null)) a.falta = 1;
  return a;
}
