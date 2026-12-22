"""Gera data/exercises.json, data/foods.json e as folhas de fotos img/ex/N.webp (14 exercícios por folha, 2 posições cada).

Uso: python3 tools/gerar-dados.py <free-exercise-db> <tabela_taco>
"""
import json, sys, unicodedata
from pathlib import Path
from PIL import Image

EXDB, TACO = Path(sys.argv[1]), Path(sys.argv[2])
APP = Path(__file__).resolve().parent.parent

# id no free-exercise-db | nome em português | músculo principal
EXERCICIOS = """
Barbell_Bench_Press_-_Medium_Grip|Supino reto com barra|peito
Dumbbell_Bench_Press|Supino reto com halteres|peito
Smith_Machine_Bench_Press|Supino reto no Smith|peito
Machine_Bench_Press|Supino reto na máquina|peito
Barbell_Incline_Bench_Press_-_Medium_Grip|Supino inclinado com barra|peito
Incline_Dumbbell_Press|Supino inclinado com halteres|peito
Smith_Machine_Incline_Bench_Press|Supino inclinado no Smith|peito
Leverage_Incline_Chest_Press|Supino inclinado na máquina|peito
Decline_Barbell_Bench_Press|Supino declinado com barra|peito
Decline_Dumbbell_Bench_Press|Supino declinado com halteres|peito
Dumbbell_Flyes|Crucifixo reto com halteres|peito
Incline_Dumbbell_Flyes|Crucifixo inclinado com halteres|peito
Butterfly|Voador (peck deck)|peito
Cable_Crossover|Crossover na polia alta|peito
Low_Cable_Crossover|Crossover na polia baixa|peito
Flat_Bench_Cable_Flyes|Crucifixo no banco com cabos|peito
Pushups|Flexão de braço|peito
Dips_-_Chest_Version|Paralelas para peito|peito
Straight-Arm_Dumbbell_Pullover|Pullover com halter|peito
Wide-Grip_Lat_Pulldown|Puxada alta aberta|costas
Close-Grip_Front_Lat_Pulldown|Puxada alta fechada|costas
V-Bar_Pulldown|Puxada com triângulo|costas
Underhand_Cable_Pulldowns|Puxada supinada|costas
One_Arm_Lat_Pulldown|Puxada unilateral|costas
Pullups|Barra fixa pronada|costas
Chin-Up|Barra fixa supinada|costas
Weighted_Pull_Ups|Barra fixa com carga|costas
Straight-Arm_Pulldown|Pulldown com braços estendidos|costas
Rope_Straight-Arm_Pulldown|Pulldown com corda|costas
Bent_Over_Barbell_Row|Remada curvada com barra|costas
Reverse_Grip_Bent-Over_Rows|Remada curvada supinada|costas
One-Arm_Dumbbell_Row|Remada unilateral com halter (serrote)|costas
Seated_Cable_Rows|Remada baixa no cabo|costas
Seated_One-arm_Cable_Pulley_Rows|Remada baixa unilateral|costas
T-Bar_Row_with_Handle|Remada cavalinho|costas
Lying_T-Bar_Row|Remada cavalinho com apoio|costas
Leverage_Iso_Row|Remada na máquina|costas
Leverage_High_Row|Remada alta na máquina articulada|costas
Dumbbell_Incline_Row|Remada com halteres no banco inclinado|costas
Smith_Machine_Bent_Over_Row|Remada curvada no Smith|costas
Inverted_Row|Remada invertida|costas
Seated_Barbell_Military_Press|Desenvolvimento sentado com barra|ombros
Standing_Military_Press|Desenvolvimento em pé com barra|ombros
Dumbbell_Shoulder_Press|Desenvolvimento com halteres|ombros
Arnold_Dumbbell_Press|Desenvolvimento Arnold|ombros
Machine_Shoulder_Military_Press|Desenvolvimento na máquina|ombros
Smith_Machine_Overhead_Shoulder_Press|Desenvolvimento no Smith|ombros
Side_Lateral_Raise|Elevação lateral com halteres|ombros
Seated_Side_Lateral_Raise|Elevação lateral sentado|ombros
Cable_Seated_Lateral_Raise|Elevação lateral na polia|ombros
Front_Dumbbell_Raise|Elevação frontal com halteres|ombros
Front_Cable_Raise|Elevação frontal na polia|ombros
Front_Plate_Raise|Elevação frontal com anilha|ombros
Reverse_Machine_Flyes|Crucifixo inverso na máquina|ombros
Reverse_Flyes|Crucifixo inverso com halteres|ombros
Cable_Rear_Delt_Fly|Crucifixo inverso no cabo|ombros
Face_Pull|Face pull|ombros
Upright_Barbell_Row|Remada alta com barra|ombros
Upright_Cable_Row|Remada alta na polia|ombros
Barbell_Shrug|Encolhimento com barra|trapezio
Dumbbell_Shrug|Encolhimento com halteres|trapezio
Barbell_Curl|Rosca direta com barra|biceps
EZ-Bar_Curl|Rosca direta com barra W|biceps
Dumbbell_Bicep_Curl|Rosca direta com halteres|biceps
Dumbbell_Alternate_Bicep_Curl|Rosca alternada|biceps
Hammer_Curls|Rosca martelo|biceps
Cable_Hammer_Curls_-_Rope_Attachment|Rosca martelo na corda|biceps
Incline_Dumbbell_Curl|Rosca no banco inclinado|biceps
Preacher_Curl|Rosca Scott com barra|biceps
Machine_Preacher_Curls|Rosca Scott na máquina|biceps
Cable_Preacher_Curl|Rosca Scott na polia|biceps
Concentration_Curls|Rosca concentrada|biceps
Standing_Biceps_Cable_Curl|Rosca direta na polia|biceps
Spider_Curl|Rosca spider|biceps
Reverse_Barbell_Curl|Rosca inversa|antebraco
Palms-Up_Barbell_Wrist_Curl_Over_A_Bench|Rosca de punho|antebraco
Triceps_Pushdown|Tríceps pulley com barra|triceps
Triceps_Pushdown_-_Rope_Attachment|Tríceps na corda|triceps
Triceps_Pushdown_-_V-Bar_Attachment|Tríceps pulley com barra V|triceps
Reverse_Grip_Triceps_Pushdown|Tríceps pulley inverso|triceps
Cable_One_Arm_Tricep_Extension|Tríceps unilateral na polia|triceps
Triceps_Overhead_Extension_with_Rope|Tríceps francês na corda|triceps
Standing_Dumbbell_Triceps_Extension|Tríceps francês com halter|triceps
EZ-Bar_Skullcrusher|Tríceps testa com barra W|triceps
Lying_Dumbbell_Tricep_Extension|Tríceps testa com halteres|triceps
Close-Grip_Barbell_Bench_Press|Supino fechado|triceps
Tricep_Dumbbell_Kickback|Tríceps coice|triceps
Dips_-_Triceps_Version|Paralelas para tríceps|triceps
Bench_Dips|Mergulho no banco|triceps
Machine_Triceps_Extension|Tríceps na máquina|triceps
Barbell_Squat|Agachamento livre|quadriceps
Front_Barbell_Squat|Agachamento frontal|quadriceps
Smith_Machine_Squat|Agachamento no Smith|quadriceps
Hack_Squat|Agachamento hack|quadriceps
Dumbbell_Squat|Agachamento com halteres|quadriceps
Bodyweight_Squat|Agachamento sem carga|quadriceps
Plie_Dumbbell_Squat|Agachamento sumô com halter|quadriceps
Leg_Press|Leg press 45°|quadriceps
Leg_Extensions|Cadeira extensora|quadriceps
Single-Leg_Leg_Extension|Cadeira extensora unilateral|quadriceps
Split_Squat_with_Dumbbells|Agachamento búlgaro com halteres|quadriceps
Dumbbell_Lunges|Avanço com halteres|quadriceps
Barbell_Walking_Lunge|Passada com barra|quadriceps
Dumbbell_Step_Ups|Subida no banco com halteres|quadriceps
Lying_Leg_Curls|Mesa flexora|posterior
Seated_Leg_Curl|Cadeira flexora|posterior
Standing_Leg_Curl|Flexora em pé|posterior
Romanian_Deadlift|Levantamento terra romeno|posterior
Stiff-Legged_Barbell_Deadlift|Stiff com barra|posterior
Stiff-Legged_Dumbbell_Deadlift|Stiff com halteres|posterior
Good_Morning|Bom dia com barra|posterior
Sumo_Deadlift|Levantamento terra sumô|posterior
Barbell_Deadlift|Levantamento terra|posterior
Barbell_Hip_Thrust|Elevação pélvica com barra|gluteos
Butt_Lift_Bridge|Elevação pélvica no chão|gluteos
One-Legged_Cable_Kickback|Glúteo na polia|gluteos
Glute_Kickback|Glúteo quatro apoios|gluteos
Pull_Through|Pull through na polia|gluteos
Thigh_Abductor|Cadeira abdutora|gluteos
Thigh_Adductor|Cadeira adutora|adutores
Standing_Calf_Raises|Panturrilha em pé na máquina|panturrilha
Seated_Calf_Raise|Panturrilha sentado|panturrilha
Calf_Press_On_The_Leg_Press_Machine|Panturrilha no leg press|panturrilha
Smith_Machine_Calf_Raise|Panturrilha no Smith|panturrilha
Hyperextensions_Back_Extensions|Extensão lombar no banco romano|lombar
Crunches|Abdominal supra|abdomen
Cable_Crunch|Abdominal na polia|abdomen
Ab_Crunch_Machine|Abdominal na máquina|abdomen
Decline_Crunch|Abdominal no banco declinado|abdomen
Reverse_Crunch|Abdominal infra no chão|abdomen
Hanging_Leg_Raise|Elevação de pernas na barra|abdomen
Knee_Hip_Raise_On_Parallel_Bars|Elevação de joelhos na paralela|abdomen
Russian_Twist|Abdominal russo|abdomen
Plank|Prancha|abdomen
Ab_Roller|Roda abdominal|abdomen
"""
MUSC = {'chest':'peito','lats':'costas','middle back':'costas','lower back':'lombar','traps':'trapezio',
 'shoulders':'ombros','biceps':'biceps','triceps':'triceps','forearms':'antebraco','quadriceps':'quadriceps',
 'hamstrings':'posterior','glutes':'gluteos','abductors':'gluteos','adductors':'adutores','calves':'panturrilha',
 'abdominals':'abdomen'}
EQ = {'barbell':'barra','dumbbell':'halteres','cable':'polia','machine':'maquina','body only':'corpo',
 'e-z curl bar':'barra','other':'outro',None:'outro'}

db = {e['id']: e for e in json.loads((EXDB/'dist/exercises.json').read_text())}
saida, folhas = [], []
POR = 14
(APP/'img/ex').mkdir(parents=True, exist_ok=True)
for linha in EXERCICIOS.strip().splitlines():
    eid, nome, musc = linha.split('|')
    e = db[eid]
    sec = []
    for m in e['primaryMuscles'] + e['secondaryMuscles']:
        m = MUSC.get(m)
        if m and m != musc and m not in sec: sec.append(m)
    eq = 'maquina' if 'Smith' in eid or eid == 'Leg_Press' else EQ.get(e['equipment'], 'outro')
    n, linha_f = divmod(len(saida), POR)
    if not linha_f: folhas.append(Image.new('RGB', (640, 214 * POR), 'white'))
    saida.append({'id': eid, 'nome': nome, 'musculo': musc, 'sec': sec, 'eq': eq, 'foto': [n, linha_f]})
    for i, img in enumerate(e['images'][:2]):
        im = Image.open(EXDB/'exercises'/img).convert('RGB')
        esc = max(320/im.width, 214/im.height)
        im = im.resize((round(im.width*esc), round(im.height*esc)), Image.LANCZOS)
        x, y = (im.width-320)//2, (im.height-214)//2
        folhas[n].paste(im.crop((x, y, x+320, y+214)), (320*i, 214*linha_f))
for n, f in enumerate(folhas): f.save(APP/'img/ex'/f'{n}.webp', quality=58, method=6)
(APP/'data').mkdir(exist_ok=True)
(APP/'data/exercises.json').write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in saida) + '\n]\n')

def num(v):
    return round(float(v), 1) if isinstance(v, (int, float)) else 0.0
foods = []
for a in json.loads((TACO/'TACO.json').read_text()):
    if not isinstance(a['energy_kcal'], (int, float)): continue  # sem energia medida na TACO
    foods.append({'id': f"t{a['id']}", 'nome': a['description'].replace(' ,', ','), 'kcal': round(a['energy_kcal']),
      'p': num(a['protein_g']), 'c': num(a['carbohydrate_g']), 'g': num(a['lipid_g']), 'fib': num(a['fiber_g'])})
# Itens comuns que faltam na TACO: valores típicos de rótulo, por 100 g ou 100 ml.
EXTRA = """
Whey protein concentrado, pó|400|78|8|6|0
Whey protein isolado, pó|370|88|3|1|0
Creatina, pó|0|0|0|0|0
Albumina, pó|370|82|6|0|0
Leite integral|60|3.1|4.6|3.2|0
Leite semidesnatado|46|3.1|4.7|1.6|0
Leite desnatado|34|3.2|4.8|0.2|0
Iogurte natural desnatado|42|4.1|6|0.2|0
Iogurte grego natural|95|6|5|5.5|0
Iogurte proteico, sem açúcar|60|10|4.5|0.3|0
Queijo cottage|98|11|3.4|4.3|0
Queijo muçarela light|250|28|2|14|0
Requeijão light|170|10|4|13|0
Pão integral de forma|245|11|42|3.5|6.5
Pão sírio|270|9|55|1.2|2.5
Wrap integral|290|8.5|48|6.5|6
Tapioca, goma hidratada|240|0|60|0|0
Pasta de amendoim integral|600|26|20|48|7
Atum em água, escorrido|110|25|0|1|0
Peito de peru fatiado|105|19|3|1.8|0
Batata-doce na airfryer|115|1.8|26|0.3|3.5
Arroz com feijão, meio a meio|102|3.7|20.8|0.4|5
Clara de ovo pasteurizada|48|10.5|0.8|0|0
Barra de proteína|350|33|32|11|8
Granola sem açúcar|420|11|60|14|9
Molho de tomate pronto|40|1.4|7.5|0.4|1.5
Ketchup|105|1.2|25|0.1|0.5
Maionese light|250|0.6|8|24|0
Açaí com guaraná|110|0.8|21|2.7|1.5
Refrigerante zero|0|0|0|0|0
Energético zero|4|0|0.5|0|0
Cerveja pilsen|41|0.6|3.3|0|0
Pizza de muçarela|270|11.5|31|11|1.8
Hambúrguer de fast food com queijo|255|13|26|11|1.5
Batata frita de fast food|310|3.4|41|15|3.8
Sushi, combinado misto|145|6|24|2.5|1
"""
for i, l in enumerate(EXTRA.strip().splitlines()):
    n, *v = l.split('|'); k, p, c, g, f = map(float, v)
    foods.append({'id': f'r{i}', 'nome': n, 'kcal': round(k), 'p': p, 'c': c, 'g': g, 'fib': f, 'rotulo': 1})
(APP/'data/foods.json').write_text('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in foods) + '\n]\n')
print(len(saida), 'exercícios;', len(foods), 'alimentos')
