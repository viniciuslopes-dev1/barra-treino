// Nomes e figuras de comida. A tabela TACO escreve "Frango, peito, sem pele, grelhado"; na tela sai "Peito de frango sem pele grelhado".
export const limpa = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const maius = (s) => s[0].toUpperCase() + s.slice(1);

export function bonito(nome) {
  let n = nome.replace(/\/10minutos/, '').replace(/\s*\(\d+%\s?de lipídeos\)/, '').replace(/\s+/g, ' ').replace(/,(?=\S)/g, ', ');
  n = n.replace(/^Carne, bovina, (contra-filé|coxão|filé|fraldinha|picanha|maminha|patinho|lagarto|músculo|acém|cupim|costela|paleta|peito|flanco|miolo|capa|fígado|língua|bucho|almôndegas|charque)/, '$1')
    .replace(/^Carne, bovina, seca/, 'carne seca').replace(/^Frango, (peito|coxa|sobrecoxa|asa|coração|fígado|filé)/, '$1 de frango').replace(/^Porco, (bisteca|costela|lombo|orelha|pernil|rabo)/, '$1 de porco')
    .replace(/^Lingüiça, (frango|porco)/, 'linguiça de $1').replace(/^Ovo, de galinha, (clara|gema)/, '$1 de ovo').replace(/^Ovo, de galinha, inteiro/, 'ovo').replace(/^Pão, trigo, /, 'pão ').replace(/^Pão, (milho|aveia|glúten), forma/, 'pão de forma de $1').replace(/^Pão forma, integral/, 'pão de forma integral')
    .replace(/^Leite, de vaca, /, 'leite ').replace(/^Macarrão, trigo, /, 'macarrão ').replace(/mingnon/, 'mignon').replace(/, (?!meio a meio)/g, ' ').replace(/^pão forma integral/, 'pão de forma integral');
  return maius(n.trim());
}

const FIG = [
  [/^whey|^creatina|^albumina|isolado|em po$|, po$/, 'po'], [/^barra de prot|^granola|^aveia|^cereal|^cereais|^mingau|^linhaca|^gergelim|^canjica|^tabule/, 'cereal'],
  [/^arroz com feij|^baiao|^arroz carret|tropeiro|^virado|^feijoada|^cuscuz|^estrogonofe|^bife a cav|^barreado|^vaca at|^dobradinha|^vatapa|^manicoba|^quibebe|^marmita|^prato/, 'prato'], [/^arroz/, 'arroz'], [/^feijao, broto|^ervilha|^vagem/, 'folha'],
  [/^feijao|^lentilha|^grao-|^soja|^tremoco|^guandu/, 'feijao'], [/^omelete|^ovo.*(frito|mexid)/, 'ovofrito'], [/^ovo|^clara|^gema/, 'ovo'],
  [/^pao.*frances|^torrada/, 'baguete'], [/^pao.*queijo|^salgad|^coxinha|^croquete|^empada|^pastel|^quibe|^acaraje|^bolinho/, 'salgado'], [/^wrap|^pao sirio|^tapioca/, 'wrap'], [/^pao|^sanduiche|^misto/, 'pao'],
  [/^banana/, 'banana'], [/^maca,|^maca$/, 'maca'], [/^laranja|^mexerica|^tangerina/, 'laranja'], [/^pera/, 'pera'], [/^uva/, 'uva'], [/^manga|^mamao|^caja/, 'manga'], [/^abacaxi/, 'abacaxi'], [/^melancia/, 'melancia'], [/^melao/, 'melao'], [/^morango/, 'morango'], [/^kiwi/, 'kiwi'], [/^abacate/, 'abacate'],
  [/^limao/, 'limao'], [/^pessego|^goiaba|^caqui|^nespera/, 'pessego'], [/^acerola|^pitanga|^cereja|^ameixa/, 'cereja'], [/^acai|^jabut|^jamel/, 'acai'], [/^agua de coco|^coco/, 'coco'], [/^suco|, suco/, 'suco'],
  [/^tomate, (ext|mol|pur)|^molho|^ketchup|^maionese|^shoyu|^catchup/, 'pote'], [/^tomate/, 'tomate'], [/^batata, fr|^batata frita|chips/, 'fritas'], [/^batata.*doce|^mandioca|^inhame|^cara,/, 'batatadoce'], [/^batata|^nhoque/, 'batata'], [/^cenoura/, 'cenoura'], [/^milho|^polenta|^pamonha|^curau/, 'milho'], [/^brocolis|^couve-flor/, 'brocolis'], [/^pepino|^abobrinha|^chuchu/, 'pepino'], [/^alho/, 'alho'], [/^cebola,/, 'cebola'], [/^pimentao/, 'pimentao'], [/^berinjela/, 'berinjela'], [/^salada|^seleta|^salpicao/, 'salada'],
  [/^alface|^rucula|^couve|^agriao|^espinafre|^repolho|^acelga|^chicoria|^almeirao|^alfavaca|^aipo|^caruru|^catalonha|^cebolinha|^coentro|^manjericao|^mostarda|^serralha|^taioba|^salsa|^jilo|^quiabo|^maxixe|^palmito|^jurubeba/, 'folha'], [/^abobora|^beterraba|^nabo|^rabanete/, 'cenoura'], [/^caju|^graviola|^cupuacu|^maracuja|^umbu|^jaca|^jambo|^pinha|^atemoia|^pequi|^tucuma|^macauba|^abiu|^ciriguela|^carambola|^tamarindo|^pupunha/, 'manga'], [/^figo|^roma/, 'uva'], [/^porquinho/, 'peixe'], [/^cana/, 'refri'], [/^sarapatel|^tacaca|^tucupi/, 'tigela'], [/^chantilly/, 'leite'], [/^cacau/, 'chocolate'], [/^amendoim|^pasta de amen|^pacoca|^pe-de/, 'amendoim'], [/^castanha|^amendoa|^noz|^pinhao/, 'castanha'],
  [/^queijo|^requeij|^ricota/, 'queijo'], [/^iogurte|^leite|^bebida lac|^creme de leite|^leite ferm/, 'leite'], [/^manteiga|^margarina/, 'manteiga'], [/^azeit|^oleo/, 'azeite'],
  [/^hamburguer de fast/, 'burger'], [/^hamburguer|^almondega/, 'carne'], [/^frango|^peru|^peito de (fr|pe)/, 'frango'], [/^lingu/, 'linguica'], [/^presunto|^bacon|^mortad|^salame|^toucinho|^apresun/, 'bacon'], [/costela|^porco/, 'costela'], [/^carne|^bife|^patinho|^picanha|^alcatra/, 'carne'],
  [/^atum, conserva|^sardinha, cons|^atum em/, 'lata'], [/^camarao/, 'camarao'], [/^caranguejo/, 'caranguejo'], [/^sushi|^temaki/, 'sushi'], [/^peixe|^tilapia|^salmao|^merluza|^pescad|^atum|^sardinha|^bacalhau|^abadejo|^cacao, posta|^pintado|^corvina|^lambari|^corimb|^dourada|^manjuba|^tucunare/, 'peixe'],
  [/^pizza/, 'pizza'], [/^macarrao|^lasanha|^yakisoba|^espaguete/, 'macarrao'], [/^sopa|^caldo de (c|g)/, 'tigela'], [/^pipoca/, 'pipoca'], [/^biscoito|^bolacha|^cookie/, 'biscoito'], [/^bolo|^quindim|^torta/, 'bolo'], [/chocolate|^achocol/, 'chocolate'], [/^mel,|^melado/, 'mel'], [/^doce|^cocada|^maria mole|^gelatina|^geleia|^rapadura|^marmelada|^acucar/, 'doce'],
  [/^cafe|^capuccino/, 'cafe'], [/^cha,|^mate/, 'cha'], [/^cerveja/, 'cerveja'], [/^refrig|^energet|^bebida iso/, 'refri'], [/^farinha|^farofa|^amido|^fuba|^fecula|^polvilho/, 'trigo'], [/^agua/, 'agua'], [/^sal|^tempero/, 'sal'],
];
const memo = new Map();
export function figura(nome) {
  if (!memo.has(nome)) { const t = limpa(nome || ''); memo.set(nome, (FIG.find(([r]) => r.test(t)) || FIG.find(([r]) => r.source.length > 3 && new RegExp(r.source.replaceAll('^', '\\b')).test(t)) || [0, 'talher'])[1]); }
  return memo.get(nome);
}

// ---------- Lista de compras ----------

const SECOES = [['Carnes, peixes e ovos', 'ovo ovofrito frango carne costela linguica bacon peixe camarao caranguejo burger lata'], ['Hortifrúti', 'banana maca laranja pera uva manga abacaxi melancia melao morango kiwi abacate limao pessego cereja acai coco tomate batata batatadoce cenoura brocolis pepino alho cebola pimentao berinjela salada folha'],
  ['Laticínios e frios', 'queijo leite manteiga'], ['Mercearia', 'arroz feijao pao baguete wrap macarrao cereal trigo amendoim castanha azeite pote cafe cha po mel doce milho biscoito chocolate sal pipoca']];
/** O cardápio usa comida pronta; na compra ela vira peso cru, com fator médio de cozimento. */
export function paraCompra(nome, g) {
  const t = limpa(nome), f = figura(nome);
  let k = 1;
  if (/cozid/.test(t) && f === 'arroz') k = 2.6;
  else if (/cozid/.test(t) && f === 'feijao') k = 2.4;
  else if (/(assad|grelhad|cozid)/.test(t) && ['frango', 'carne', 'costela', 'peixe', 'linguica'].includes(f)) k = 0.7;
  const n = bonito(k === 1 ? nome : nome.replace(/,?\s*(assad|grelhad|cozid)[oa]s?/i, '')), sec = SECOES.find(([, l]) => l.split(' ').includes(f))?.[0] || 'Outros';
  const ovo = f === 'ovo' && !/clara|gema|pasteur|codorna/.test(t);
  return { nome: ovo ? 'Ovo' : n, g: g / k, un: ovo ? g / 50 : null, sec, cru: k !== 1 };
}
export function listaCompras(plano) {
  const m = new Map();
  for (const d of Object.values(plano || {})) for (const l of Object.values(d)) for (const i of l) {
    const c = paraCompra(i.nome, i.q), a = m.get(c.nome);
    if (a) { a.g += c.g; if (a.un != null) a.un += c.un || 0; } else m.set(c.nome, c);
  }
  const teto = (v) => Math.ceil(v - 1e-6); // 1400 / 0,7 dá 2000,0000000000002
  const qt = (c) => (c.un != null ? `${teto(c.un)} un.` : c.g >= 1000 ? `${(teto(c.g / 100) / 10).toLocaleString('pt-BR')} kg` : `${teto(c.g / 10) * 10} g`);
  return [...SECOES.map((s) => s[0]), 'Outros'].map((s) => [s, [...m.values()].filter((c) => c.sec === s).sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => ({ ...c, qt: qt(c) }))]).filter(([, l]) => l.length);
}
