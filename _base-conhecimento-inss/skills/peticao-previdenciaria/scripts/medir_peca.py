#!/usr/bin/env python3
"""Medidor mecânico de peça previdenciária. Onda 140 (16/09/2026), ajustado na Onda 174 ao método do titular (REQUERIMENTOS, documento "em anexo" na inicial, linha "# " do nome da ação) e na Onda 176 à linguagem do juízo de Catanduva (references/ESTILO-MODELO.md).

Lê a peça em Markdown e devolve PASSA ou FALHA com a lista exata do que
está fora do padrão de escrita do escritório. A skill NÃO entrega peça
que falhe aqui. Ela reescreve e mede de novo.

Calibração empírica de 16/09/2026 no papel do escritório (Bookman Old
Style 12pt, A4, margens 1,5/2/2,75/2 cm, recuo 2 cm, espaçamento 1,5),
medida com soffice e pdftotext: UMA LINHA TEM CERCA DE DEZ PALAVRAS.
Três linhas são 30 palavras, quatro são 40.

Onda 206 (24/12/2026), manual único: mede também a DENSIDADE (IDs, datas, artigos e trechos entre
aspas por 100 palavras). Calibração em duas peças de dezembro de 2026 que o titular considerou
cansativas, com 6,4 e 7,0 por 100 palavras. O mesmo recurso, reescrito pelo manual, fica abaixo de 4,5.

Uso:  python3 medir_peca.py peca.md [--tipo inicial|inominado|laudo|crps|embargos|comum|memorial|ms] [--extensao-livre] [--pdf saida.pdf]
Saída: relatório no stdout, código 0 se PASSA e 1 se FALHA.
"""
import os, re, sys, argparse, subprocess

PAL_LINHA = 10                       # calibrado
PARAG_MAX = 65                       # Onda 176, alvo 3 a 5 linhas (30 a 55), teto 6 linhas (65)
FRASE_LONGA = 32                     # Onda 206, frase de 12 a 25, dividir acima de 30; acima disso só com transcrição
DENSIDADE_MAX = 4.5                  # Onda 206, interrupções por 100 palavras de fundamentação
DENSO_PARAG = 5                      # interrupções em um único parágrafo
EXTENSAO_FOLGA = 1.25                # acima disso, só com --extensao-livre
FRASE_CURTA = 12                     # frase com menos de 12 palavras (Onda 157, alinhado ao PADRAO-DE-ESCRITA)
SEQ_CURTAS = 3                       # 3 seguidas = truncamento
PAGINAS = {'inicial':7,'inominado':4,'laudo':3,'crps':3,'embargos':2,'comum':2,'memorial':2,'ms':5}
# Onda 225 (26/12/2026), páginas estimadas pela diagramação do md2docx.js, em pontos. A estimativa anterior,
# de 300 palavras por página, ignorava títulos, tabelas, citações e fecho e indicou 5 páginas em peça de 7.
PAG_ALTURA = 742                     # A4 menos as margens do md2docx.js
LINHA_15, LINHA_1 = 21.2, 14.1       # Bookman 12pt em espaço 1,5 e em espaço simples
CAR_LINHA, CAR_CITACAO, CAR_TITULO = 70, 53, 52   # caracteres por linha

ADJ_VEDADOS = r'\b(inconteste|terminantemente|absolutamente(?!\s+incapaz)|manifestamente|flagrante(?:mente)?|absurd[oa]|basilares?|induvidos[oa](?:mente)?|escancarad[oa]|gritante|esdr[úu]xul[oa]|desesperador[a]?|abandonad[oa] à pr[óo]pria sorte|cristalin[oa]|patente(?:mente)?|evidentemente|obviamente|claramente|inequ[íi]voc[oa]s?(?:mente)?|indubit[áa]vel(?:mente)?)\b'
FORMULAS_VAZIAS = r'(?i)\b(é cediço|é de se ver|como se sabe|vale ressaltar|importante mencionar|em apertada síntese|sem dúvida|insta salientar|cumpre ressaltar|mister se faz|resta claro|resta evidente|à luz dos mais comezinhos|os mais basilares|princípios de justiça|senão vejamos|como medida de direito e de justiça|devidamente comprovad[oa]s?|lhe sendo cabível|decisão precipitada|socorrer ao amparo)\b'   # Onda 182, fórmulas do modelo de 2024 retiradas do método
ANTECIPACAO_RX = r'(?i)\b(nem|não|tampouco) se (diga|alegue|argumente|objete|sustente|invoque|cogite)\b|\bpoder-se-ia (objetar|alegar|argumentar|sustentar|dizer|cogitar)\b|\b(eventual|possível) (alegação|objeção|argumento) d[oa] (INSS|Autarquia|réu|ré|parte contrária)\b|\b(ainda que|caso|se) (o INSS|a Autarquia) (alegue|sustente|argumente|venha a)\b|\b(o INSS|a Autarquia(?: Federal)?|a Procuradoria|a defesa) (?:provavelmente |certamente )?(sustentará|alegará|argumentará|invocará|dirá|poderá (?:sustentar|alegar|argumentar|invocar))\b|\bé previsível que\b|\b(defesa|tese|alegação) previsível\b'   # Onda 195, refutação de argumento não levantado entrega ao INSS a matéria de defesa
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
# Onda 216 (26/12/2026), erros de forma fixa da skill revisao-gramatical, fora de trecho entre aspas.
# Crase em geral, vírgula, ambiguidade e coesão dependem de leitura e ficam com a skill.
GRAMATICA_TROCAR = [(r'(?i)\bà partir\b', 'a partir, sem crase'), (r'(?i)\bhouveram\b', 'houve, impessoal'),
    (r'(?i)\bfazem (?:mais de |cerca de |quase )?(?:\d+|um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|\w+nta|vinte|muitos|alguns) (?:anos|meses|dias|semanas)\b', 'faz, impessoal'),
    (r'(?i)\b(?:vai|vão|irá|irão) estar \w+ndo\b', 'gerundismo; futuro simples'), (r'(?i)\ba nível d[eoa]s?\b', 'em nível de, no âmbito de ou nada'),
    (r'(?i)\bhá (?:[\w/]+ ){1,3}(?:anos?|m[eê]s(?:es)?|dias?|semanas?) atrás\b', 'pleonasmo; há dois anos'), (r'(?i)\beis que\b', 'porque ou uma vez que'),
    (r'(?i)\bà medida em que\b|\bna medida que\b', 'à medida que (proporção) ou na medida em que (causa)'),
    (r'(?i)\bhaja visto\b', 'haja vista'), (r'(?i)\btratam-se de\b', 'trata-se de'),
    # Onda 231 (28/12/2026), verbo da fala e marca de conversa; "pedido" e "fala" (substantivo) não caem
    (r'(?i)\b(?:ped(?:e|em|iu|iram|ia|iam|ir|indo)|peço)\b', 'requereu (INSS ou juízo), pleiteou (ação), solicitou (documento), exigiu (INSS) ou determinou (juiz)'),
    (r'(?i)\b(?:fal(?:ou|aram)|ach(?:a|am|ou|aram|o)) que\b', 'afirmou, declarou, consignou ou concluiu, conforme quem fala'),
    (r'(?i)\bentr(?:a|am|ou|aram|ar) com (?:(?:a|o|os|um|uma) )?(?:ação|recurso|pedido|requerimento|mandado|processo|embargos)\b', 'ajuizou, interpôs, impetrou, opôs ou requereu'),
    (r'(?i)\b(?:tipo assim|basicamente|na verdade|né)\b', 'marca de conversa; retirar'),
    # vício forense de forma fixa; ênfase, latim e termo jurídico trocado dependem de leitura
    (r'(?i)\b(?:outrossim|destarte|inobstante|mormente)\b|(?<!\buma )\bvez que\b', 'conectivo arcaico; além disso, assim, apesar de, sobretudo ou uma vez que'),
    (r'(?i)\b(?:exordial|peça (?:vestibular|inaugural)|Carta Magna|Pretório Excelso)\b', 'nome enfeitado; petição inicial, Constituição Federal ou Supremo Tribunal Federal'),
    (r'(?i)\b(?:supra ?citad|supramencionad|retromencionad)[oa]s?\b', 'remissão de cartório; esse, essa'),
    (r'(?i)\brest(?:a|am|ou|aram) (?:comprovad|demonstrad|evidenciad|provad|clar|evidente|incontrovers)\w*', 'restar não é verbo de ligação; o documento comprova'),
    (r'(?i)\bsendo (?:certo )?que\b|\b(?:até|mesmo) porque\b', 'frase esticada; ponto, "e" ou "porque"'),
    (r'(?i)\bé cediço\b|\bnão há (?:que se )falar\b|\bsalta aos olhos\b', 'preâmbulo vazio; afirmar diretamente'),
    (r'(?i)\b(?:acordo amigável|outra alternativa|elo de ligação)\b', 'redundância; acordo, alternativa ou elo'),
    (r'(?i)\bpor conta d[eoa]s?\b', 'em razão de'),
    (r'(?i)\b(?:ação|processo) (?:foi )?julgad[oa] (?:im|parcialmente )?procedente\b', 'procedente ou improcedente é o pedido, não a ação'),
    # 28/12/2026, lista VICIOS-DA-PECA.md; "em face do INSS", "respeitosamente" e "egrégia" no endereçamento são fórmula da casa e não caem
    (r'(?i)\bjunto (?:ao|à) (?:INSS|autarquia|tribunal|juízo|CNIS|junta|CRPS|TRF3?|STJ|STF)\b', 'requereu ao INSS, recorreu ao Tribunal, registro no CNIS'),
    (r'(?i)\bem sede d[eoa]\b', 'em recurso, no recurso'),
    (r'(?i)\bajuiz\w+ (?:o |um )?recurso\b', 'interpor recurso'),
    (r'(?i)\b(?:recurso|apelação|agravo) (?:interpost[oa] )?em face d[ao]\b', 'recurso contra'),
    (r'(?i)\bdefend(?:e|em|eu|eram) que\b', 'sustenta que'),
    (r'(?i)\b(?:compulsando|irresignad[oa]s?|hodiernamente|por derradeiro|antes de mais nada|mister se faz)\b|\bcolhe-se dos autos\b|\b(?:impende|insta) \w+r\b', 'preâmbulo ou arcaísmo; retirar'),
    (r'(?i)\bcom (?:fulcro|espeque|supedâneo|arrimo) (?:em|n[oa]s?)\b', 'com fundamento em'),
    (r'(?i)\bno bojo d[eoa]s?\b', 'nos autos, no processo'),
    (r'(?i)\b(?:no que (?:tange|pertine)|nesse diapasão|nessa toada|nesta esteira)\b', 'quanto a, ou nada'),
    (r'(?i)\b(?:farta documentação|vasta jurisprudência|robusto conjunto probatório|sem sombra de dúvidas?)\b', 'indicar o documento ou o precedente'),
    (r'(?i)\bportador(?:a|es|as)? de deficiência\b', 'pessoa com deficiência'),
    (r'(?i)\bfo(?:i|ram) procedid[oa]s?\b', 'procedeu-se a')]
# Onda 196 (11/12/2026), regra primordial da prova: conclusão sem prova e conceito sem o caso
DOC_RX = r'(?i)(\bID\s*\d|em anexo|\bfls?\.\s*\d|laudo|\bPPP\b|perfil profissiogr|LTCAT|\bCNIS\b|CTPS|carteira de trabalho|\bCAT\b|comunicação de acidente|relatório|atestado|exame|resson[âa]ncia|tomografia|processo administrativo|comunicação de decisão|carta de|certidão|contrato|nota fiscal|autodeclaração|declaração|prontuário|receitu|documento|\bse[çc][ãa]o \d|\bitem \d)'
CONCLUSAO_RX = r'(?i)\b(rest(?:a|am|ou|aram) (?:demonstrad|comprovad)\w*|(?:está|estão|foi|foram|ficou|ficaram) (?:demonstrad|comprovad)\w*|(?:comprovad|preenchid|satisfeit)[oa]s? (?:tod[oa]s )?(?:os|as) requisitos|faz jus a[o]?s? benefício|direito (?:está|resta) (?:demonstrado|comprovado))'
CONCEITO_RX = r'(?i)(segundo a doutrina|a doutrina (?:ensina|define|leciona|conceitua|entende|majoritária)|conforme (?:a )?doutrina|consoante (?:a )?doutrina|na lição de|nas palavras de|conceitua-se|define-se como|entende-se por)'
INTERRUPCAO_RX = r'(\bIDs?\s*\d+|\b\d{1,2}/\d{1,2}/\d{4}\b|\b[Aa]rts?\.\s*\d+|["“][^"”]{3,}["”])'   # Onda 206

def paragrafos(md):
    """Divide em blocos, ignorando títulos, tabelas, citações recuadas e linhas de estrutura."""
    out=[]; sec='(sem seção)'
    for blk in re.split(r'\n\s*\n', md):
        b=blk.strip()
        if not b: continue
        if b.startswith('#'):
            sec=re.sub(r'^#+\s*','',b.split('\n')[0]); continue
        if re.search(r'(?i)\bTel\.?:|^OAB/|^(Recorrente|Recorrido|Impetrante|Embargante)s?:', b): continue   # assinatura, endereço e partes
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

def paginas(md):
    """Páginas estimadas, com a fração da última. O número definitivo é o do PDF (--pdf)."""
    h=90   # timbre da primeira página
    n=lambda txt,car: max(1, -(-len(txt)//car))
    for b in re.split(r'\n\s*\n', md):
        b=b.strip(); x=re.sub(r'\*+|^@\w+:\s*|^>\s?|\n>','',b)
        if not b: continue
        if b=='@quebra': h=-(-h//PAG_ALTURA)*PAG_ALTURA
        elif b.startswith('@fecho'): h+=3*(LINHA_15+12)+24+3*LINHA_1
        elif re.match(r'##+ ', b): h+=LINHA_1*(1+n(x,CAR_TITULO))+8
        elif b.startswith('|'):
            for l in b.split('\n'):
                cel=[c.strip() for c in l.strip().strip('|').split('|')]
                if not re.match(r'^\|\s*:?-', l): h+=4+11.8*max(n(c, max(6, 84//len(cel)-2)) for c in cel)
            h+=LINHA_1
        else: h+=12+LINHA_15*(n(x,CAR_CITACAO) if b.startswith('>') else n(x+' '*8,CAR_LINHA))
    return h/PAG_ALTURA

def paginas_pdf(caminho):
    """Páginas reais do PDF gerado, pelo pdfinfo (poppler)."""
    r=subprocess.run(['pdfinfo',caminho],capture_output=True,text=True)
    m=re.search(r'^Pages:\s+(\d+)', r.stdout, re.M)
    if not m: sys.exit(f'Não foi possível contar as páginas de {caminho}: {r.stderr.strip()}')
    return int(m.group(1))

def frases(p):
    return [f.strip() for f in re.split(r'(?<=[\.\!\?;])(?<!\b[Aa]rt\.)(?<!\b[Aa]rts\.)(?<!\bpág\.)(?<!\bpágs\.)(?<!\bRel\.)(?<!\bfl\.)(?<!\bfls\.)\s+', p) if f.strip()]   # abreviatura não encerra frase

def medir(md, tipo, extensao_livre=False, pag_real=None):
    achados=[]; ps=paragrafos(md)
    total=sum(len(p.split()) for _,p in ps)
    # 1. paragrafo fora da faixa
    for sec,p in ps:
        n=len(p.split())
        qualificacao = bool(re.search(r'(?i)\bCPF\b|vem,? respeitosamente|perante V\. ?Exa', p))
        if n>PARAG_MAX and qualificacao:
            continue   # qualificação civil é parágrafo único por padrão do escritório
        if n>PARAG_MAX:
            achados.append(('IMPORTANTE', f'Parágrafo com {n} palavras (~{-(-n//PAL_LINHA)} linhas) em "{sec}". Teto 65, cerca de seis linhas. Retirar o que não decide e, se restarem dois raciocínios, dividir.', p[:110]))
    LISTA_RX = r'(?i)requeriment|pedido|quesito'   # Onda 174, itens numerados de requerimentos e quesitos não são prosa
    # 2. truncamento, sequencia de frases curtas
    for sec,p in ps:
        if re.search(LISTA_RX, sec): continue
        fs=frases(p); seq=0
        for f in fs:
            seq = seq+1 if len(f.split())<FRASE_CURTA else 0
            if seq>=SEQ_CURTAS:
                achados.append(('IMPORTANTE', f'Texto truncado em "{sec}", {SEQ_CURTAS} ou mais frases seguidas com menos de {FRASE_CURTA} palavras. Unir as que se explicam.', p[:110])); break
    # 2b. frase longa e parágrafo sem conectivo (Onda 163)
    for sec,p in ps:
        if re.search(LISTA_RX, sec) or re.search(r'(?i)\bCPF\b|respeitosamente', p): continue
        fs=frases(p)
        for f in fs:
            if len(f.split())>FRASE_LONGA and not re.search(r'["“]', f):   # com transcrição, a frase pode passar de 40 (Onda 176)
                achados.append(('MENOR', f'Frase com {len(f.split())} palavras em "{sec}". Acima de {FRASE_LONGA}, dividir ou retirar o que não decide.', f[:110])); break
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
            if m: achados.append(('MENOR', f'"{m.group(0)}" em "{sec}". Vocabulário do manual (seção 10), {troca}.', p[:110]))
        sem_aspas=re.sub(r'["“][^"”]*["”]', '', p)
        for rx,troca in GRAMATICA_TROCAR:
            m=re.search(rx, sem_aspas)
            if m: achados.append(('MENOR', f'"{m.group(0)}" em "{sec}". Gramática (revisao-gramatical), {troca}.', p[:110]))
    # 3b. regra primordial da prova (Onda 196): conclusão sem prova e parágrafo de conceito sem o caso
    for sec,p in ps:
        if re.search(LISTA_RX, sec) or re.search(DOC_RX, p): continue
        m=re.search(CONCLUSAO_RX, p)
        if m: achados.append(('IMPORTANTE', f'Conclusão sem prova "{m.group(0)}" em "{sec}". Indicar o fato e o documento que a sustentam ou, se já estão no texto, retirar a repetição.', p[:110]))
        m=re.search(CONCEITO_RX, p)
        if m: achados.append(('IMPORTANTE', f'Parágrafo de conceito "{m.group(0)}" sem documento do caso em "{sec}". Retirar, ou trocar pelo fato do caso.', p[:110]))
    # 4. densidade (Onda 206): o que cansa é a interrupção, e a correção é retirar
    fund=[(s,p) for s,p in ps if not re.search(LISTA_RX, s) and not re.search(r'(?i)\bCPF\b|respeitosamente', p)]
    n_int=sum(len(re.findall(INTERRUPCAO_RX, p)) for _,p in fund); n_pal=sum(len(p.split()) for _,p in fund)
    dens=100*n_int/n_pal if n_pal else 0
    if n_pal>=150 and dens>DENSIDADE_MAX:
        achados.append(('IMPORTANTE', f'Densidade de {dens:.1f} interrupções por 100 palavras ({n_int} IDs, datas, artigos e trechos entre aspas), acima de {DENSIDADE_MAX}. Retirar os que não mudam a decisão (ESTILO-MODELO, seção 5), a começar pelos parágrafos apontados abaixo.', ''))
    for sec,p in fund:
        k=len(re.findall(INTERRUPCAO_RX, p))
        if k>=DENSO_PARAG: achados.append(('MENOR', f'{k} IDs, datas, artigos ou aspas em um parágrafo de "{sec}". Manter os que decidem.', p[:110]))
    # 5. dois-pontos logicos fora de citacao
    for sec,p in ps:
        m=re.search(r'([^\s]+)\s*:\s+(\S+)', p)
        if m and not p.startswith('"') and re.search(r'[a-zà-ú\)]:\s+[a-zà-úA-Z]', p) and not re.search(r'(?i)(seguinte|seguintes|termos|verbis|literal|abaixo|a saber|dispõe|estabelece|prevê|determina|assim redigid[oa]|in verbis):\s', p) and not re.search(r':\s+(["“]|[a-zI]\)|\d+[\.\)]|[IVX]+\s*[-–])', p):
            achados.append(('MENOR', f'Dois-pontos antes de complemento que não é citação nem enumeração, em "{sec}". Trocar por conectivo ou subordinação.', p[:110]))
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
        if n>=2: achados.append(('MENOR', f'{n} artigos transcritos em recuo em "{sec}". Transcrever apenas o dispositivo cuja interpretação o INSS contestou e usar remissão na frase para o restante (ESTILO-MODELO, seção 5).', ''))
    # 7. orcamento
    teto=PAGINAS.get(tipo); pag=pag_real or paginas(md)
    if teto:
        # Onda 206: até 25% acima, aviso; além disso reprova, salvo peça com várias teses (--extensao-livre), com o excesso informado ao titular
        if pag>teto: achados.append(('IMPORTANTE' if pag>teto*EXTENSAO_FOLGA and not extensao_livre else 'MENOR', f'Extensão {"medida no PDF" if pag_real else "estimada"} de {pag:.1f} páginas para {teto}. Retirar reforço, repetição e histórico não usado (ESTILO-MODELO, seções 4 e 5), nunca o fato, a prova ou a conta do ponto controvertido. Se a peça tem várias teses e cada uma exige o espaço, usar --extensao-livre e informar ao titular, fora da peça, o excesso e o motivo.', ''))
    return achados, ps, total, pag

def sem_auditoria(arquivo):
    """Onda 225: peça do fluxo completo (com peca.leitura.md ao lado) redigida antes da auditoria da leitura."""
    base=re.sub(r'\.md$','',arquivo)
    if not os.path.exists(base+'.leitura.md'): return False
    aud=base+'.auditoria.md'
    return not (os.path.exists(aud) and re.search(r'^\W*AUDITORIA DA LEITURA\W+APROVADA\b', open(aud,encoding='utf-8').read(), re.M))

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('arquivo'); ap.add_argument('--tipo',default='inicial'); ap.add_argument('--extensao-livre',action='store_true'); ap.add_argument('--pdf',help='PDF gerado, para contar as páginas reais')
    a=ap.parse_args(); md=open(a.arquivo,encoding='utf-8').read()
    achados, ps, total, pag = medir(md, a.tipo, a.extensao_livre, paginas_pdf(a.pdf) if a.pdf else None)
    if sem_auditoria(a.arquivo): achados.append(('CRÍTICO','Peça redigida sem a linha AUDITORIA DA LEITURA: APROVADA em peca.auditoria.md. Concluir a etapa 0-C, corrigir o mapa e, depois, redigir.',''))
    ordem={'CRÍTICO':0,'IMPORTANTE':1,'MENOR':2}; achados.sort(key=lambda x: ordem[x[0]])
    grave=[x for x in achados if x[0] in ('CRÍTICO','IMPORTANTE')]
    print(f'Peça medida. {len(ps)} parágrafos, {total} palavras, {pag:.1f} páginas {"no PDF" if a.pdf else "estimadas"} (tipo {a.tipo}, orçamento {PAGINAS.get(a.tipo,"?")}).')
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
