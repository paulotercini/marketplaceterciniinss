"""Autoteste do medidor (Onda 176). Rodar: python3 teste_medir_peca.py"""
import medir_peca as m

def achados(md, tipo='comum'):
    return [msg for _, msg, _ in m.medir(md, tipo)[0]]

# título do exemplo do titular passa; a versão coloquial com oração adjetiva cai
assert not any('Título' in a for a in achados('## 2. DO PERÍODO DE 60 DIAS DE TEMPO DE CONTRIBUIÇÃO ESTADUAL NÃO COMPUTADO NA REVISÃO\n\nTexto.'))
assert any('oração adjetiva' in a for a in achados('## 2. DOS SESSENTA DIAS DO TEMPO ESTADUAL QUE A REVISÃO NÃO LANÇOU\n\nTexto.'))
# data no título continua vedada
assert any('Título' in a for a in achados('## 3. DO PERÍODO DE 01/02/1990 A 03/04/1995\n\nTexto.'))
# vocabulário a trocar
assert any('posto que' in a for a in achados('O pedido procede, posto que o formulário registra a sujeição habitual e permanente ao agente nocivo durante todo o intervalo.'))
# frase longa sem transcrição cai; com transcrição passa
longa = ' '.join(['palavra']*45) + '.'
assert any('Frase com' in a for a in achados(longa))
assert not any('Frase com' in a for a in achados(' '.join(['palavra']*40) + ' "trecho literal do documento transcrito".'))
# Onda 184: lei em recuo é IMPORTANTE em laudo, embargos e CRPS; na inicial, um artigo por seção passa
recuo='## 2. DA OMISSÃO\n\n> **Art. 1.022.** Cabem embargos de declaração contra qualquer decisão judicial.\n'
assert any('Lei transcrita em recuo' in a for a in achados(recuo,'embargos'))
assert not any('Lei transcrita em recuo' in a for a in achados(recuo,'inicial'))
assert any('remissões a artigo' in a for a in achados(' '.join(f'art. {i}' for i in range(1,9)),'crps'))
print('ok')
# termo técnico "absolutamente incapaz" não é intensificador
assert not any('Adjetivo' in a for a in achados('A prescrição não corre contra o dependente absolutamente incapaz, nos termos do art. 198, I, do Código Civil, de modo que o termo inicial é a data do óbito.'))
print('ok 2')
# registro formal (12/10/2026): coloquialismo cai, a forma corrigida pelo titular passa
for col in ['Na revisão discutiram-se só os salários de contribuição.', 'A matéria ficou nos motivos da sentença.', 'A soma chega a 85 pontos.', 'A razão social mostra a atividade.', 'O agente está fora do rol.', 'A Parte Autora levou ao INSS os mesmos formulários.', 'A Parte Autora começou na roça.', 'É o caso que a regra dos pontos livra do fator.']:
    assert any('coloquial' in a for a in achados(col)), col
for formal in ['Na revisão discutiram-se apenas os salários de contribuição.', 'A matéria constou apenas dos motivos da sentença.', 'A soma alcança 85 pontos.', 'A razão social indica a atividade.', 'O agente não integra o rol.', 'A Parte Autora apresentou ao INSS os mesmos formulários.', 'A Parte Autora iniciou o trabalho rural.', 'É hipótese em que a regra dos pontos afasta o fator.']:
    assert not any('coloquial' in a for a in achados(formal)), formal
print('ok 3')
# 17/10/2026: "havia chegado", "manda" e o órgão reduzido caem; a forma do titular passa
ruim='O recurso especial havia chegado 395 dias após o acórdão da Junta, e o art. 26, § 1º, da Portaria DIRBEN/INSS 996/2022 manda desconsiderar a relevação.'
a=achados(ruim)
assert any('foi interposto' in x for x in a) and any('determina' in x for x in a) and any('Junta de Recursos' in x for x in a), a
boa='O recurso especial foi interposto 395 dias após a prolação do acórdão da Junta de Recursos. Para a aferição dessa definitividade, o art. 26, § 1º, da Portaria DIRBEN/INSS 996/2022 determina que seja afastada a hipótese de relevação da intempestividade prevista no Regimento Interno do CRPS.'
assert not any(('coloquial' in x or 'órgão reduzido' in x) for x in achados(boa)), achados(boa)
assert not any('determina' in x for x in achados('O mandado de segurança foi impetrado contra a autoridade.'))
print('ok 4')
# Onda 182: fórmulas do modelo de 2024 e lei transcrita em excesso
assert any('senão vejamos' in x for x in achados('Entretanto, está equivocado o entendimento da Autarquia Federal, pois a Parte Autora está incapacitada para o trabalho, senão vejamos.'))
duas='## 3. DO BENEFÍCIO\n\n> **Art. 42.** Texto.\n\n> **Art. 43.** Texto.\n\nA Parte Autora preenche os requisitos porque o laudo registra a incapacidade total desde a data do requerimento administrativo.'
assert any('artigos transcritos' in x for x in achados(duas))
uma='## 3. DO BENEFÍCIO\n\n> **Art. 42.** Texto.\n\n> **§ 2º** Texto.\n\nA Parte Autora preenche os requisitos porque o laudo registra a incapacidade total desde a data do requerimento administrativo.'
assert not any('artigos transcritos' in x for x in achados(uma))
print('ok 5')
# Onda 195: parágrafo que antecipa defesa não levantada cai; refutação do argumento da contestação passa
for ant in ['Nem se diga que o INSS deveria ter sido intimado antes da expedição do ofício requisitório.', 'Poder-se-ia objetar que o PPP é extemporâneo, mas o formulário reproduz o LTCAT.', 'Não se alegue que a Parte Autora perdeu a qualidade de segurado.', 'Eventual alegação do INSS de uso de EPI eficaz não prospera.']:
    assert any('Antecipação de defesa' in a for a in achados(ant)), ant
assert not any('Antecipação de defesa' in a for a in achados('Na contestação de ID 4521, o INSS alega a extemporaneidade do PPP, contudo o formulário reproduz as medições do LTCAT de 2019.'))
print('ok 195')
# Onda 196 (11/12/2026), regra primordial da prova
assert any('Conclusão sem prova' in a for a in achados('Deste modo, restou demonstrado o preenchimento de todos os requisitos legais para a concessão do benefício pretendido pela Parte Autora nesta ação.'))
assert not any('Conclusão sem prova' in a for a in achados('Deste modo, restou demonstrado o preenchimento dos requisitos, porque o perfil profissiográfico previdenciário (ID 1234) registra ruído de 92 dB(A) durante todo o período.'))
assert any('Parágrafo de conceito' in a for a in achados('Segundo a doutrina, a aposentadoria especial é devida ao segurado que trabalhou exposto a agentes nocivos à saúde durante o tempo exigido em lei, de modo que o benefício tem natureza preventiva.'))
assert not any('Parágrafo de conceito' in a for a in achados('Segundo a doutrina, o requisito se preenche pela exposição habitual, e o laudo técnico de condições ambientais do trabalho (ID 55) registra exposição em toda a jornada.'))
assert any('Adjetivo' in a for a in achados('A incapacidade é inequívoca e o relatório médico do ortopedista registra a limitação para carga acima de cinco quilos desde março.'))
print('ok 6')
# Onda 206 (24/12/2026), manual único: densidade, extensão e previsão da defesa
denso='## 2. DA INCAPACIDADE\n\n'+'\n\n'.join(['Em 02/06/2026 a Parte Autora juntou o relatório de 28/05/2026 (ID 111) e o exame (ID 112), em desacordo com o art. 473 do CPC, e o laudo registra "acompanhamento".']*8)
leve='## 2. DA INCAPACIDADE\n\n'+'\n\n'.join(['O perito não examinou a prova mais importante do processo. O exame feito semanas antes da perícia indicava inflamação quase cinco vezes acima do limite de referência (ID 112).']*8)
assert any(s=='IMPORTANTE' and 'Densidade' in x for s,x,_ in m.medir(denso,'laudo')[0])
assert not any('Densidade' in x or 'em um parágrafo' in x for x in achados(leve,'laudo'))
extensa='\n\n'.join(['A Parte Autora trabalhou na lavoura com a família durante todo o período e vendia a produção na feira.']*50)
sev=lambda livre: [s for s,x,_ in m.medir(extensa,'embargos',livre)[0] if 'Extensão' in x]
assert sev(False)==['IMPORTANTE'] and sev(True)==['MENOR'], (sev(False),sev(True))
for prev in ['O INSS sustentará que o formulário é extemporâneo.', 'É previsível que a Autarquia Federal negue o vínculo.', 'A Autarquia Federal poderá alegar a perda da qualidade de segurado.']:
    assert any('Antecipação de defesa' in x for x in achados(prev)), prev
# parágrafo curto e direto não é defeito
assert not achados('O perito não examinou o ultrassom.')
# abreviatura não encerra frase
assert len(m.frases('O recurso segue os arts. 41 e 42 da lei. A Parte Autora trabalha (pág. 3).'))==2
print('ok 206')
# Onda 216 (26/12/2026), erros gramaticais de forma fixa: a errada cai, a correta passa, a citação literal não se corrige
gram=lambda t: any('Gramática' in x for x in achados(t))
for errada, certa in [('O benefício é devido à partir do requerimento.', 'O benefício é devido a partir do requerimento.'),
        ('Houveram contribuições no período.', 'Houve contribuições no período.'),
        ('Fazem dois anos que o benefício cessou.', 'Os documentos fazem prova de dois anos de trabalho.'),
        ('O INSS vai estar analisando o pedido.', 'O INSS vai analisar o pedido.'),
        ('A nível de recurso, a prova foi aceita.', 'O ruído supera o nível tolerado.'),
        ('A doença começou há dois anos atrás.', 'A doença começou há dois anos.'),
        ('O pedido procede, eis que há prova.', 'O pedido procede, uma vez que há prova.'),
        ('A dor aumenta à medida em que o esforço cresce.', 'A dor aumenta à medida que o esforço cresce.'),
        ('O pedido procede, haja visto o laudo.', 'O pedido procede, haja vista o laudo.'),
        ('Tratam-se de períodos especiais.', 'Trata-se de períodos especiais.'),
        # Onda 231 (28/12/2026), verbo da fala e marca de conversa
        ('A Parte Autora pediu o benefício ao INSS.', 'A Parte Autora requereu o benefício, e o pedido foi negado.'),
        ('A testemunha falou que ele trabalhava na lavoura.', 'A segurada tem perda da fala que impede o trabalho.'),
        ('Outrossim, o laudo é claro.', 'Além disso, o laudo é claro.'),
        ('O vínculo é válido, vez que consta da CTPS.', 'O vínculo é válido, uma vez que consta da CTPS.'),
        ('A exordial descreve o período.', 'A petição inicial descreve o período.'),
        ('O laudo supracitado descreve a lesão.', 'Esse laudo descreve a lesão.'),
        ('Restou comprovado o vínculo.', 'A CTPS comprova o vínculo que resta computar.'),
        ('Trabalhou em duas empresas, sendo que a última faliu.', 'Trabalhou em duas empresas, e a última faliu.'),
        ('Não há que se falar em prescrição.', 'Não há prescrição.'),
        ('Não há outra alternativa terapêutica.', 'Não há alternativa terapêutica.'),
        ('Parou de trabalhar por conta da doença.', 'Era segurado por conta própria.'),
        ('A ação foi julgada improcedente.', 'O pedido foi julgado improcedente na ação.'),
        ('A Parte Autora entrou com a ação em 2024.', 'A Parte Autora ajuizou a ação em 2024.'),
        ('Na verdade, o laudo é omisso.', 'O laudo é omisso.'),
        ('A segurada requereu o benefício junto ao INSS.', 'O laudo foi colocado junto ao prontuário.'),
        ('Em sede de recurso, juntou o PPP.', 'No recurso, juntou o PPP da sede da empresa.'),
        ('A Parte Autora ajuizou recurso.', 'A Parte Autora interpôs recurso na ação que ajuizou.'),
        ('Trata-se de recurso em face da sentença.', 'Trata-se de ação que move em face do INSS.'),
        ('A Autarquia Federal defende que o ruído é baixo.', 'O advogado que defende o segurado juntou o PPP.'),
        ('Compulsando os autos, o PPP indica ruído.', 'O PPP indica ruído.'),
        ('Insta frisar que o laudo é omisso.', 'A instância administrativa terminou.'),
        ('Requer, com fulcro no art. 57, a concessão do benefício.', 'Requer, com fundamento no art. 57, a concessão do benefício.'),
        ('O laudo consta no bojo dos autos.', 'O laudo consta dos autos.'),
        ('No que tange ao ruído, o PPP é claro.', 'Quanto ao ruído, o PPP é claro.'),
        ('A farta documentação prova o labor.', 'A documentação prova o labor.'),
        ('O segurado é portador de deficiência.', 'O segurado é pessoa com deficiência.'),
        ('Foi procedida a leitura do laudo.', 'Procedeu-se à leitura do laudo.')]:
    assert gram(errada), errada
    assert not gram(certa), certa
assert not gram('O perito escreveu "houveram melhoras à partir de março" no laudo.')
print('ok 216')
# Onda 225 (26/12/2026): páginas pela diagramação e pelo PDF, e redação apenas depois da auditoria da leitura
import os, tempfile
corpo='\n\n'.join(['## 1. DOS FATOS']+['A Parte Autora trabalhou na lavoura com a família durante todo o período e vendia a produção na feira.']*50)
assert m.paginas(corpo+'\n\n@fecho')>m.paginas(corpo)>sum(len(p.split()) for _,p in m.paragrafos(corpo))/300
assert m.paginas('Texto.\n\n@quebra\n\nTexto.')>1
exemplar=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','references','EXEMPLAR-PI-INCAPACIDADE.md')
assert 5<m.paginas(open(exemplar,encoding='utf-8').read())<=6   # PDF real do exemplar, 6 páginas
assert any('medida no PDF de 7.0' in x for _,x,_ in m.medir(corpo,'ms',pag_real=7)[0])
with tempfile.TemporaryDirectory() as d:
    f=os.path.join(d,'peca.md'); g=lambda n,t: open(os.path.join(d,n),'w',encoding='utf-8').write(t)
    assert not m.sem_auditoria(f)
    g('peca.leitura.md','x'); assert m.sem_auditoria(f)
    g('peca.auditoria.md','AUDITORIA DA LEITURA: REPROVADA\n'); assert m.sem_auditoria(f)
    g('peca.auditoria.md','AUDITORIA DA LEITURA: APROVADA\n'); assert not m.sem_auditoria(f)
print('ok 225')
