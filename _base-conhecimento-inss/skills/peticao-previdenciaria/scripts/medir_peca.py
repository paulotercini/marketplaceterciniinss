#!/usr/bin/env python3
"""Medidor mecânico de peça previdenciária. Onda 140 (16/09/2026), ajustado na Onda 174 ao método do titular (REQUERIMENTOS, documento "em anexo" na inicial, linha "# " do nome da ação) e na Onda 176 à linguagem do juízo de Catanduva (references/ESTILO-MODELO.md).

Lê a peça em Markdown e devolve PASSA ou FALHA com a lista exata do que
está fora do padrão de escrita do escritório. A skill NÃO entrega peça
que falhe aqui. Ela reescreve e mede de novo.

Calibração empírica de 16/09/2026 no papel do escritório (Bookman Old
Style 12pt, A4, margens 1,5/2/2,75/2 cm, recuo 2 cm, espaçamento 1,5),
medida com soffice e pdftotext: UMA LINHA TEM CERCA DE DEZ PALAVRAS.
Três linhas são 30 palavras, quatro são 40.

Uso:  python3 medir_peca.py peca.md [--tipo inicial|inominado|laudo|crps|embargos|comum|memorial|ms]
Saída: relatório no stdout, código 0 se PASSA e 1 se FALHA.
"""
import re, sys, argparse

PAL_LINHA = 10                       # calibrado
PARAG_MIN, PARAG_MAX = 20, 65        # Onda 176, alvo 3 a 5 linhas (30 a 55), teto 6 linhas (65). Decisões do juízo, mediana 28,5 a 33
FRASE_LONGA = 40                     # Onda 176, frase de 15 a 30, até 40; acima disso só com transcrição
FRASE_CURTA = 12                     # frase com menos de 12 palavras (Onda 157, alinhado ao PADRAO-DE-ESCRITA)
SEQ_CURTAS = 3                       # 3 seguidas = truncamento
PAGINAS = {'inicial':7,'inominado':4,'laudo':3,'crps':3,'embargos':2,'comum':2,'memorial':2,'ms':5}
PAL_PAGINA = 300                     # ~30 linhas úteis x 10 palavras, descontando títulos

ADJ_VEDADOS = r'\b(inconteste|terminantemente|absolutamente(?!\s+incapaz)|manifestamente|flagrante(?:mente)?|absurd[oa]|basilares?|induvidos[oa](?:mente)?|escancarad[oa]|gritante|esdr[úu]xul[oa]|desesperador[a]?|abandonad[oa] à pr[óo]pria sorte|cristalin[oa]|patente(?:mente)?|evidentemente|obviamente|claramente|inequ[íi]voc[oa]s?(?:mente)?|indubit[áa]vel(?:mente)?)\b'
FORMULAS_VAZIAS = r'(?i)\b(é cediço|é de se ver|como se sabe|vale ressaltar|importante mencionar|em apertada síntese|sem dúvida|insta salientar|cumpre ressaltar|mister se faz|resta claro|resta evidente|à luz dos mais comezinhos|os mais basilares|princípios de justiça|senão vejamos|como medida de direito e de justiça|devidamente comprovad[oa]s?|lhe sendo cabível|decisão precipitada|socorrer ao amparo)\b'   # Onda 182, fórmulas do modelo de 2024 retiradas do método
ANTECIPACAO_RX = r'(?i)\b(nem|não|tampouco) se (diga|alegue|argumente|objete|sustente|invoque|cogite)\b|\bpoder-se-ia (objetar|alegar|argumentar|sustentar|dizer|cogitar)\b|\b(eventual|possível) (alegação|objeção|argumento) d[oa] (INSS|Autarquia|réu|ré|parte contrária)\b|\b(ainda que|caso|se) (o INSS|a Autarquia) (alegue|sustente|argumente|venha a)\b|\b(o|a) (INSS|Autarquia|r[ée]u|ré|Procuradoria|parte contrária)( certamente| provavelmente| por certo| decerto)? (sustentará|alegará|dirá|argumentará|invocará|objetará|afirmará|defenderá|tentará|apontará|(poderá|deverá|tende a|costuma) (alegar|sustentar|argumentar|invocar|objetar|afirmar|dizer|defender|negar|apontar))\b|\bé (previsível|provável|possível|de se esperar) que (o INSS|a Autarquia|o réu|a parte contrária) (alegue|sustente|argumente|invoque|objete|afirme|diga|defenda)\b|\b(defesa|objeção|alegação) (previsível|provável|esperada) d[oa] (INSS|Autarquia|réu|parte contrária)\b'   # Ondas 195 e 199, refutação ou previsão de argumento não levantado entrega ao INSS a matéria de defesa
VOCAB_TROCAR = [(r'(?i)\bposto que\b', 'posto que é concessivo; para causa, porque ou haja vista'), (r'(?i)\btão-somente\b', 'tão somente'), (r'\bNCPC\b', 'CPC'), (r'(?i)\bo \(a\) autor \(a\)', 'a Parte Autora'), (r'\bExplico\.', 'conclusão curta seguida de explicação; inverter a ordem'),
    # registro formal (12/10/2026), coloquialismos corrigidos pelo titular; tabela em ESTILO-MODELO.md
    (r'(?i)\bsó\b', 'coloquial; apenas'), (r'(?i)\bfic(?:ou|aram) n[oa]s? motivos\b', 'coloquial; constou apenas dos motivos'),
    (r'(?i)\bcheg(?:a|am|ou|aram) (?:a \d|em \d)', 'coloquial; alcança, ou completa-se em'), (r'(?i)\bmostr(?:a|am|ou|aram)\b', 'coloquial; indica ou demonstra'),
    (r'(?i)\b(?:está|estão|ficou|ficaram) fora d[oa]s?\b', 'coloquial; não integra'), (r'(?i)\blev(?:ou|aram) ao INSS\b', 'coloquial; apresentou ao INSS'),
    (r'(?i)\bna roça\b', 'coloquial; trabalho rural'), (r'(?i)\blivr(?:a|am)\b', 'coloquial; afasta'),
    # 17/10/2026, correções do titular
    (r'(?i)\b(?:havia|haviam|tinha|tinham)\s+chegado\b|\bcheg(?:ou|aram)\b', 'coloquial; foi interposto, foi protocolado ou foi apresentado'),
    (r'(?i)\bmand(?:a|am|ou|aram)\b', 'coloquial; a norma determina, dispõe ou estabelece'),
    (r'\bJunta\b(?!\s+de\s+Recursos)|\bCâmara\b(?!\s+de\s+Julgamento)', 'órgão reduzido; Junta de Recursos ou Câmara de Julgamento, por extenso')]
# Onda 196 (11/12/2026), regra primordial da prova: conclusão sem prova e conceito sem o caso
DOC_RX = r'(?i)(\bID\s*\d|em anexo|\bfls?\.\s*\d|laudo|\bPPP\b|perfil profissiogr|LTCAT|\bCNIS\b|CTPS|carteira de trabalho|\bCAT\b|comunicação de acidente|relatório|atestado|exame|resson[âa]ncia|tomografia|processo administrativo|comunicação de decisão|carta de|certidão|contrato|nota fiscal|autodeclaração|declaração|prontuário|receitu|documento|\bse[çc][ãa]o \d|\bitem \d)'
CONCLUSAO_RX = r'(?i)\b(rest(?:a|am|ou|aram) (?:demonstrad|comprovad)\w*|(?:está|estão|foi|foram|ficou|ficaram) (?:demonstrad|comprovad)\w*|(?:comprovad|preenchid|satisfeit)[oa]s? (?:tod[oa]s )?(?:os|as) requisitos|faz jus a[o]?s? benefício|direito (?:está|resta) (?:demonstrado|comprovado))'
CONCEITO_RX = r'(?i)(segundo a doutrina|a doutrina (?:ensina|define|leciona|conceitua|entende|majoritária)|conforme (?:a )?doutrina|consoante (?:a )?doutrina|na lição de|nas palavras de|conceitua-se|define-se como|entende-se por)'
ART_RX = r'\b(art(?:igo)?s?\.?\s*\d+[º°]?(?:[-\.]?[A-Z])?)'
CONECTIVO_RX = r'(?i)\b(além disso|soma-se a isso|também|porque|uma vez que|já que|visto que|por isso|por essa razão|por esse motivo|de modo que|assim|dessa forma|desse modo|portanto|logo|ocorre que|todavia|contudo|entretanto|no entanto|ainda assim|mesmo diante|tampouco|na sequência|a partir de então|em seguida|nesse contexto|nesse ponto|com efeito|isso porque|de fato|embora|pois|razão pela qual|diante disso|desta forma|deste modo|como visto|no ponto|daí|haja vista|na medida em que|em que pesem?|ou seja|por sua vez|especificamente|no caso concreto|ademais|nesse sentido|sendo assim|por fim)\b'
EXPLICA_RX = r'(?i)(porque|pois|uma vez que|na medida em que|de modo que|razão pela qual|o que significa|isto é|ou seja|aplica-se|incide|toma como referência|exige|exigid|prevê|previst|estabelece|assegura|garante|dispõe|disposto|determina|haja vista|a seguir|declara)'   # Onda 174, a transcrição anunciada (a seguir demonstrados) é a explicação no método do titular

def paragrafos(md):
    """Divide em blocos, ignorando títulos, tabelas, citações recuadas e linhas de estrutura."""
    out=[]; sec='(sem seção)'
    for blk in re.split(r'\n\s*\n', md):
        b=blk.strip()
        if not b: continue
        if b.startswith('#'):
            sec=re.sub(r'^#+\s*','',b.split('\n')[0]); continue
        if b.startswith('|') or b.startswith('>') or b.startswith('```') or b.startswith('---') or b.startswith('[') or b.startswith('@'): continue
        if re.match(r'^(\*\*)?[A-ZÀ-Ú][^a-z]{3,}(\*\*)?\.?$', b.split('\n')[0]) and len(b.split())<8: continue  # linha de rótulo
        out.append((sec, ' '.join(b.split())))
    return out

TITULO_MAX = 16                      # palavras no título de seção (Onda 162; Onda 176, o exemplo do titular tem 14)
TITULO_DADO_RX = r'(?<![/\d.])\b(19|20)\d{2}\b|\b\d{1,2}/\d{1,2}(/\d{2,4})?\b|\bID\s*\d|\d\s*dB|\d\s*%|R\$'
TITULO_ORACAO_RX = r'(?i)\b(que|onde|qual|quais|cuj[oa]s?)\b|\blan[çc]\w*'   # Onda 176, oração adjetiva desenvolvida e verbo coloquial (o particípio técnico, como NÃO COMPUTADO, passa)
TITULO_VALOR_RX = r'(?i)\b(comprovad[oa]s?|demonstrad[oa]s?|indevid[oa]s?|ilega(l|is)|abusiv[oa]s?|equivocad[oa]s?|err[ôo]ne[oa]s?|desde|arbitr[áa]ri[oa]s?|flagrante|manifest[oa]|inequ[íi]voc[oa]|evidente|absurd[oa]|injust[oa]|mantid[oa]|total e permanente)\b'

def titulos(md):
    """Títulos de seção em Markdown, sem os # e sem a numeração."""
    out=[]
    for linha in md.splitlines():
        if linha.startswith('##'):   # '# ' é a linha centralizada do nome da ação ou das RAZÕES, não título de seção (Onda 174)
            t=re.sub(r'^#+\s*','',linha).strip()
            t=re.sub(r'^([IVXLC]+|\d+(\.\d+)*)[\.\s\-–]+','',t).strip()
            if t: out.append(t)
    return out

def frases(p):
    return [f.strip() for f in re.split(r'(?<=[\.\!\?;])\s+', p) if f.strip()]

def medir(md, tipo):
    achados=[]; ps=paragrafos(md)
    total=sum(len(p.split()) for _,p in ps)
    # 1. paragrafo fora da faixa
    for sec,p in ps:
        n=len(p.split())
        qualificacao = bool(re.search(r'(?i)\bCPF\b|vem,? respeitosamente|perante V\. ?Exa', p))
        if n>PARAG_MAX and qualificacao:
            continue   # qualificação civil é parágrafo único por padrão do escritório
        if n>PARAG_MAX:
            achados.append(('IMPORTANTE', f'Parágrafo com {n} palavras (~{-(-n//PAL_LINHA)} linhas) em "{sec}". Teto 65, cerca de seis linhas. Dividir em dois parágrafos ligados por transição, sem retirar conteúdo.', p[:110]))
        elif n<PARAG_MIN and not re.search(r'(?i)requeriment|pedido|quesito', sec) and not re.match(r'(?i)^(requer|pede|nestes termos|termos em que|pelo exposto|diante do exposto|ante o exposto|\d+(\.\d+)*\.\s)', p):
            achados.append(('MENOR', f'Parágrafo com {n} palavras em "{sec}". Abaixo de 2 linhas, provável frase-decreto ou ideia não desenvolvida.', p[:110]))
    LISTA_RX = r'(?i)requeriment|pedido|quesito'   # Onda 174, itens numerados de requerimentos e quesitos não são prosa
    # 2. truncamento, sequencia de frases curtas
    for sec,p in ps:
        if re.search(LISTA_RX, sec): continue
        fs=frases(p); seq=0
        for f in fs:
            seq = seq+1 if len(f.split())<FRASE_CURTA else 0
            if seq>=SEQ_CURTAS:
                achados.append(('IMPORTANTE', f'Texto truncado em "{sec}", {SEQ_CURTAS} ou mais frases seguidas com menos de {FRASE_CURTA} palavras. Encadear por conectivo ou subordinação.', p[:110])); break
    # 2b. frase longa e parágrafo sem conectivo (Onda 163)
    for sec,p in ps:
        if re.search(LISTA_RX, sec): continue
        fs=frases(p)
        for f in fs:
            if len(f.split())>FRASE_LONGA and not re.search(r'["“]', f):   # com transcrição, a frase pode passar de 40 (Onda 176)
                achados.append(('MENOR', f'Frase com {len(f.split())} palavras em "{sec}". Acima de {FRASE_LONGA}, dividir em duas ligadas por conectivo.', f[:110])); break
        if len(fs)>=3 and not re.search(CONECTIVO_RX, ' '.join(fs[1:])):
            achados.append(('MENOR', f'Parágrafo de {len(fs)} frases sem transição em "{sec}". Ligar as frases por conectivo (por isso, ocorre que, além disso, de modo que).', p[:110]))
    # 3. adjetivos e formulas
    for sec,p in ps:
        for m in re.finditer(ADJ_VEDADOS, p, re.I):
            achados.append(('IMPORTANTE', f'Adjetivo de intensidade "{m.group(0)}" em "{sec}". Trocar pela descrição precisa do erro e da consequência.', p[:110]))
        for m in re.finditer(ANTECIPACAO_RX, p):
            achados.append(('IMPORTANTE', f'Antecipação de defesa "{m.group(0)}" em "{sec}". Refuta-se apenas argumento que a contestação, o recurso ou a decisão apresentaram, indicado pelo ID; argumento não levantado sai, e a fragilidade se resolve pela prova e pelo fundamento positivo (Onda 195).', p[:110]))
        for m in re.finditer(FORMULAS_VAZIAS, p):
            achados.append(('MENOR', f'Fórmula vazia "{m.group(0)}" em "{sec}". Cortar.', p[:110]))
        for rx,troca in VOCAB_TROCAR:
            m=re.search(rx, p)
            if m: achados.append(('MENOR', f'"{m.group(0)}" em "{sec}". Vocabulário do manual (Onda 176), {troca}.', p[:110]))
    # 3b. regra primordial da prova (Onda 196): conclusão sem prova e parágrafo de conceito sem o caso
    for sec,p in ps:
        if re.search(LISTA_RX, sec) or re.search(DOC_RX, p): continue
        m=re.search(CONCLUSAO_RX, p)
        if m: achados.append(('IMPORTANTE', f'Conclusão sem prova "{m.group(0)}" em "{sec}". Regra primordial: nomear documento, ID e dado, ou remeter à seção em que estão.', p[:110]))
        m=re.search(CONCEITO_RX, p)
        if m: achados.append(('IMPORTANTE', f'Parágrafo de conceito "{m.group(0)}" sem documento do caso em "{sec}". Regra primordial: trocar pelo documento e pelo dado que preenchem o requisito, ou retirar.', p[:110]))
    # 4. artigos sem explicacao, por secao
    por_sec={}
    for sec,p in ps:
        if re.search(r'(?i)pedido|requeriment', sec): continue   # no pedido o fundamento é citado por natureza
        arts=re.findall(ART_RX, p)
        if arts and not re.search(EXPLICA_RX, p):
            por_sec.setdefault(sec,[]).extend(arts)
    for sec,arts in por_sec.items():
        sev='IMPORTANTE' if len(arts)>=5 else 'MENOR'
        achados.append((sev, f'{len(arts)} dispositivo(s) citado(s) sem frase que explique a aplicação ao caso em "{sec}". {", ".join(dict.fromkeys(arts))}', ''))
    # 5. dois-pontos logicos fora de citacao
    for sec,p in ps:
        m=re.search(r'([^\s]+)\s*:\s+(\S+)', p)
        if m and not p.startswith('"') and re.search(r'[a-zà-ú\)]:\s+[a-zà-úA-Z]', p) and not re.search(r'(?i)(seguinte|seguintes|termos|verbis|literal|abaixo|a saber|dispõe|estabelece|prevê|determina|assim redigid[oa]|in verbis):\s', p) and not re.search(r':\s+(["“]|[a-zI]\)|\d+[\.\)]|[IVX]+\s*[-–])', p):
            achados.append(('MENOR', f'Dois-pontos antes de complemento que não é citação nem enumeração, em "{sec}". Trocar por conectivo ou subordinação, sem picar o período.', p[:110]))
    # 6. "conforme anexo" sem ID. Na inicial e no MS ainda não há ID, e o documento é referido "em anexo" (Onda 174, método do titular)
    for sec,p in ps:
        if tipo in ('inicial','ms'): break
        if re.search(r'(?i)(conforme|documento[s]?)\s+(em\s+)?anexo', p) and not re.search(r'\bID\s*\d', p):
            achados.append(('IMPORTANTE', f'Referência a documento sem ID em "{sec}". No PJe, todo documento entra por ID.', p[:110]))
    # 8. titulos formais e nominais (Onda 162)
    for t in titulos(md):
        erros=[]
        if not re.match(r'(?i)^D(A|O|AS|OS)\s', t) and not re.match(r'(?i)^(REQUERIMENTOS|QUESITOS)$', t): erros.append('não começa por DA, DO, DOS ou DAS')
        if len(t.split())>TITULO_MAX: erros.append(f'{len(t.split())} palavras, teto {TITULO_MAX}')
        if re.search(TITULO_DADO_RX, t): erros.append('traz ano, data, medida, valor ou ID')
        o=re.search(TITULO_ORACAO_RX, t)
        if o: erros.append(f'oração adjetiva ou verbo coloquial "{o.group(0)}" (use o particípio técnico, como NÃO COMPUTADO NA REVISÃO)')
        v=re.search(TITULO_VALOR_RX, t)
        if v: erros.append(f'termo valorativo "{v.group(0)}"')
        if erros:
            achados.append(('IMPORTANTE', f'Título fora do padrão formal e nominal, {"; ".join(erros)}. Nomear o instituto, o requisito, o vício ou o pedido, e levar o dado para a primeira frase da seção.', t))
    # 9. lei transcrita em excesso (Onda 182): mais de um artigo em recuo na mesma seção
    sec='(sem seção)'; arts_recuo={}
    for blk in re.split(r'\n\s*\n', md):
        b=blk.strip()
        if b.startswith('#'): sec=re.sub(r'^#+\s*','',b.split('\n')[0])
        elif b.startswith('>') and re.match(r'^>\s*(\*\*)?\s*Art(igo)?\.?\s*\d', b): arts_recuo[sec]=arts_recuo.get(sec,0)+1
    # Onda 184: manifestação sobre laudo, embargos e recurso administrativo não transcrevem lei em bloco
    if tipo in ('laudo','embargos','crps') and arts_recuo:
        achados.append(('IMPORTANTE', f'Lei transcrita em recuo em peça do tipo {tipo}. Nesta peça transcreve-se o trecho do laudo, da decisão ou do documento, e a lei entra por remissão curta (ESTILO-MODELO, A mesma peça em todos os ritos).', ''))
    if tipo=='crps':
        n_art=len(re.findall(r'\bart(?:igo)?s?\.?\s*\d', md, re.I))
        if n_art>6: achados.append(('MENOR', f'{n_art} remissões a artigo no recurso administrativo. Linguagem simples: citar artigo apenas quando a decisão contrariou norma expressa ou o pedido depende dele.', ''))
    for sec,n in arts_recuo.items():
        if n>=2: achados.append(('MENOR', f'{n} artigos transcritos em recuo em "{sec}". Transcrever apenas o dispositivo cuja interpretação o INSS contestou e usar remissão na frase para o restante (ESTILO-MODELO, A lei na medida).', ''))
    # 7. orcamento
    teto=PAGINAS.get(tipo); pag=total/PAL_PAGINA
    if teto:
        # Onda 181: a extensão é referência preferencial; o achado informa e nunca reprova, porque o teto obrigatório gerava cortes que prejudicavam a compreensão
        if pag>teto: achados.append(('MENOR', f'Extensão estimada de {pag:.1f} páginas, acima da referência preferencial de {teto}. Informativo. Retirar apenas repetição; nunca fato, prova, raciocínio ou transição.', ''))
    return achados, ps, total, pag

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('arquivo'); ap.add_argument('--tipo',default='inicial')
    a=ap.parse_args(); md=open(a.arquivo,encoding='utf-8').read()
    achados, ps, total, pag = medir(md, a.tipo)
    ordem={'CRÍTICO':0,'IMPORTANTE':1,'MENOR':2}; achados.sort(key=lambda x: ordem[x[0]])
    grave=[x for x in achados if x[0] in ('CRÍTICO','IMPORTANTE')]
    print(f'Peça medida. {len(ps)} parágrafos, {total} palavras, {pag:.1f} páginas estimadas (tipo {a.tipo}, orçamento {PAGINAS.get(a.tipo,"?")}).')
    med=sorted(len(p.split()) for _,p in ps); 
    if med: print(f'Parágrafo mediano {med[len(med)//2]} palavras, maior {med[-1]}, menor {med[0]}.')
    print()
    if not achados: print('PASSA. Nenhum achado.'); sys.exit(0)
    for sev,msg,trecho in achados:
        print(f'[{sev}] {msg}'); 
        if trecho: print(f'    "{trecho}…"')
    print(); print(f'{"FALHA" if grave else "PASSA COM RESSALVAS"}. {len(grave)} achado(s) grave(s), {len(achados)-len(grave)} menor(es).')
    sys.exit(1 if grave else 0)

if __name__=='__main__': main()
