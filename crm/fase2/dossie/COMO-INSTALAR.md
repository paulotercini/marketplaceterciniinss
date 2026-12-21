# Dossiê do cliente — um botão, todos os documentos

Com o **gov.br do cliente já logado**, um clique baixa tudo para a pasta do cliente:

    G:\Meu Drive\Processos\<Letra>\<Nome #CPF>\Dossie\<CNIS | Processos administrativos | …>\

**Pasta que já existe vence**: o programa procura em todas as letras, primeiro pelo `#CPF` no nome
(aceita com pontos ou faltando o zero), depois pelo nome sem acento (pastas antigas sem CPF). Cliente
novo ganha `<Letra>\Nome Capitalizado #CPF`, com da/de/do/dos/das/e em minúscula
(ex.: `M\Maria da Silva #12345678901`). Se o CRM estiver conectado e o CPF tiver ficha,
cada PDF também é anexado ao cliente (origem `dossie`).

## Instalar (uma vez por computador)

1. `chrome://extensions` (ou no Comet) → **Modo do desenvolvedor** → **Carregar sem compactação** →
   esta pasta (`dossie`).
2. Programa que grava no Drive (precisa de Python 3 e do Google Drive para computador):
   **Sem clone (colaboradores):** abra no navegador o endereço do CRM terminado em `/instalar-dossie.bat` e execute o arquivo.
   Ele copia a extensão e o programa para `%LOCALAPPDATA%\CRMTercini\dossie` (carregue a extensão dessa pasta) e registra o programa;
   rodar de novo atualiza os dois. Com clone:
   ```
   powershell -ExecutionPolicy Bypass -File host\instalar.ps1
   ```
   Drive em outra letra: `... instalar.ps1 -Raiz "H:\Meu Drive\Processos"`.
   O popup mostra "Drive: G:\Meu Drive\Processos" quando está tudo certo. Sem o programa, os
   arquivos caem em `Downloads/Dossie/<Nome CPF>/`.
3. Ícone da extensão → **⚙ configurar o CRM**: endereço do Supabase, chave anônima, e-mail e senha
   (os mesmos da extensão do CRM).
4. Em `chrome://settings/downloads`, desligue "Perguntar onde salvar cada arquivo" (só importa sem o programa).

## Usar

1. **Meu INSS** (`meu.inss.gov.br`, logado como o cliente) → ícone → **Baixar tudo desta aba**.
   Desce: dados cadastrais do CNIS (PDF + .txt, e os campos vão ao CRM para o cadastro) · CNIS completo, resumido e ano civil · declaração de beneficiário · certificado da pessoa com
   deficiência (quem tem BPC/aposentadoria PCD) · declaração de atividade · carta de concessão, laudo
   e extrato de informações do benefício (dossiê, com todas as opções) de cada benefício · CTC (quem já
   pediu uma) · extrato de pagamento dos últimos 12 meses · **cópia integral de todos os pedidos**
   (não só os do ano) · PPP eletrônico de cada vínculo · CAT.
2. **e-Recursos** (`consultaprocessos.inss.gov.br`) → mesmo botão → todos os documentos de cada recurso.
   Rode o Meu INSS antes: é dele que vem o CPF que separa os recursos do cliente quando a lista é do
   advogado.

3. **Emprega Brasil** (`servicos.mte.gov.br/spme-v2`) → **Entrar com gov.br** → espere abrir a área do
   trabalhador → mesmo botão. Desce: CTPS Digital e CTPS de outros vínculos (com todos os dados),
   extrato RAIS e extrato CAGED, seguro-desemprego (requerimentos e parcelas, em `.txt`) e informe de
   rendimentos por ano, na subpasta `CTPS RAIS CAGED`.

4. **HC Ribeirão** (`appiris.hcrp.usp.br`, logado — de preferência por **Entrar com gov.br**, que é
   de onde vem o CPF; com login pelo registro HC, vale o CPF do último dossiê do Meu INSS) → mesmo
   botão. A aba passa sozinha pelas três telas e grava em `HC Ribeirao\`:
   - **Exames**: só de imagem e de método (radiografia, tomografia, ressonância, ultrassom,
     eletroneuromiografia, densitometria, biópsia…), de **todo o período** (o filtro vai para
     "Exibir tudo"), um PDF por data. Exame de sangue fica de fora. Imagem "Em Realização" ou
     "Em processamento" ainda não tem laudo e aparece em "sem resultado".
   - **Internações**: a autorização/resumo de cada internação.
   - **Relatórios**: todos os relatórios médicos e multiprofissionais.

5. **Redesim · Minhas Empresas** (`consultacnpj.redesim.gov.br`, logado com o gov.br do cliente) → mesmo
   botão → a extensão abre "Minhas Empresas" e pede: **clique em PESQUISAR** (o portal exige hCaptcha, que
   só o seu clique gera). A lista de CNPJs vinculados ao CPF é gravada em `CNPJ\` como `.txt`.

**🗂 Abrir todos os portais** (desde 0.8.3): abre em abas os cinco portais que faltarem, para você entrar em
cada um (gov.br; HC com o login do paciente). Depois, **🔁 Rodar todos os portais**.

**🔁 Rodar todos os portais** (desde 0.8.0): um clique percorre Meu INSS → e-Recursos → Emprega Brasil →
HC → Redesim, cada um na sua aba. Usa a aba que já está aberta (é onde está o login); abre as do gov.br
que faltarem (Meu INSS, e-Recursos, Redesim); Emprega Brasil e HC só rodam se a aba logada já estiver
aberta, porque o login deles é por aba/portal. Portal sem login responde "sem sessão" e a rodada segue.
No fim a Redesim vem para a frente: é onde sobra o seu clique em PESQUISAR. O relato da rodada aparece
no popup. Para o menor número de cliques: entre no gov.br pelo Meu INSS, abra o Emprega Brasil e o HC
já logados, e clique em Rodar.

6. **CadÚnico** (`cadunicocidadao.dataprev.gov.br`, entrar com gov.br do cliente, na mesma aba em que vai rodar) → mesmo botão.
   Desce a ficha completa da família, o comprovante de cadastro e um `.txt` com integrantes e renda, em
   `CadUnico\`; a renda per capita e o grupo familiar vão à ficha do CRM.
   No fim, se a chave do **Portal da Transparência** estiver em ⚙, consulta cada integrante (BPC, Bolsa
   Família, auxílios, Safra, Defeso) e grava em `Transparencia\`.

7. **🔎 Portal da Transparência (sem login)**, no popup: digite o CPF ou NIS e a extensão consulta a pessoa
   (e os integrantes que a ficha do CRM já conhecer) sem nenhum gov.br — serve ao colaborador que não tem o
   login do cliente. Só precisa da chave da API em ⚙, que é do escritório e vale em todos os computadores.

O progresso aparece na faixa azul no rodapé da página; no fim ela diz o que veio e o que faltou.

## O que ela não faz

- Não faz login, não digita senha, não resolve captcha. O extrato de pagamento pode pedir captcha
  (o INSS liga e desliga isso): aí ele aparece em "não vieram" e se baixa pela tela.
- Uma chamada por vez, com pausa — o portal é do INSS.

## Ainda não

- **HC Ribeirão**: conferido ao vivo em 08.10.2026 tela a tela (31 relatórios, 2 internações, 3 exames
  de imagem com laudo); a volta completa pela extensão ainda não rodou.
- A lista do que é "exame de imagem" está em `regras.js` (`IMAGEM`): exame que faltar, acrescente lá.
- **Emprega Brasil**: conferido ao vivo em 07.10.2026 (CTPS digital e outros vínculos com 12 contratos, RAIS, CAGED).
- Conferido ao vivo (07.10.2026): CNIS ×3, declaração, lista de pedidos e cópia de processo.
  Só pelo código do Meu INSS, falta ver numa conta com dado: carta de concessão, laudo, extrato de
  pagamento, PPP e CAT.

Testes: `node --test testes/regras.test.js`

## O que o portal NÃO tem — na ficha do CRM (desde 0.5.1)

Além dos PDFs (📎 Anexos), cada rodada grava em `clientes.dossie` o resumo do portal:
o que baixou, o que o portal disse que **não existe** (sem CTC, sem CAT, "não possui
deficiência", benefício sem laudo) e o que falhou. A ficha do cliente mostra isso na
caixa **📂 Dossiê — o que os portais têm**, na mesma aba da aposentadoria provável.
Precisa rodar `schema_dossie.sql` no Supabase uma vez; sem isso a faixa avisa
"resumo no CRM: rode o schema_dossie.sql".
