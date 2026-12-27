# Site da Imobiliária Malaquias — como colocar no ar e como atualizar

O site é um conjunto de arquivos simples. Ele fica hospedado de graça no **GitHub Pages** e você edita imóveis e textos num painel chamado **Pages CMS** (também gratuito). Você só paga o domínio, que já tem.

Custo mensal: R$ 0. Depois de configurado, você não depende de ninguém para mudar nada.

---

## Parte 1 — Colocar o site no ar (uma vez só, cerca de 30 minutos)

### 1. Criar a conta no GitHub
1. Acesse https://github.com/signup e crie uma conta com o e-mail da imobiliária.
2. Sugestão de nome de usuário: `imobiliariamalaquias`.

### 2. Subir os arquivos do site
1. No GitHub, clique em **+ › New repository**.
2. Nome: `site`. Deixe como **Public** (o GitHub Pages gratuito exige repositório público, e o conteúdo é o mesmo que aparece no site). Clique em **Create repository**.
3. Na tela seguinte, clique em **uploading an existing file**.
4. Descompacte o arquivo `site-imobiliaria-malaquias.zip` no seu computador e arraste **todo o conteúdo da pasta** (não a pasta em si) para a página. Confira que `index.html` aparece na raiz.
   - Arquivos que começam com ponto (`.pages.yml` e `.nojekyll`) podem ficar ocultos no Windows/Mac. Se não subirem, crie-os no GitHub com **Add file › Create new file**, colando o conteúdo.
5. Clique em **Commit changes**.

### 3. Ligar o GitHub Pages
1. No repositório, vá em **Settings › Pages**.
2. Em **Source**, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**. Salve.
3. Em 1 ou 2 minutos o site aparece num endereço provisório (`https://SEU-USUARIO.github.io/site/`). Confira tudo ali **antes** de mexer no domínio.

### 4. Apontar o domínio imobiliariamalaquias.com.br
Só faça isso quando estiver satisfeito com o site no endereço provisório: ao trocar, o site antigo sai do ar.

1. Entre em https://registro.br com o CPF/CNPJ titular do domínio.
   - Se o DNS hoje é gerenciado pela empresa do site atual (InfoCenter), peça a eles para liberar ou passe a usar o DNS do Registro.br. **Antes disso, confirme se o e-mail @imobiliariamalaquias.com.br também está com eles**: se estiver, anote os registros MX do e-mail para não perder as mensagens.
2. Na zona de DNS do domínio, crie:
   - `www` → tipo **CNAME** → `SEU-USUARIO.github.io`
   - domínio sem www → tipo **A**, quatro registros: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
3. No GitHub, em **Settings › Pages › Custom domain**, digite `www.imobiliariamalaquias.com.br` e salve (o arquivo `CNAME` já vem com esse endereço).
4. Quando aparecer a opção, marque **Enforce HTTPS** (pode levar algumas horas para liberar).

---

## Parte 2 — Painel para cadastrar imóveis (uso diário)

O painel fica no próprio site: `painel.html` (link **Área do corretor** no rodapé).

### Primeira vez em cada aparelho
Abra o painel e siga os 4 passos da tela para criar a chave de acesso do GitHub. Em seguida, crie um usuário e uma senha: nas próximas vezes você entra só com eles. A chave vale por 1 ano e fica guardada só naquele navegador, protegida pela senha. A senha não pode ser recuperada; se esquecer, clique em **Esqueci o usuário ou a senha** e crie uma chave nova. O painel sai sozinho depois de 30 minutos sem uso. Não envie a chave a ninguém. Para cancelar uma chave, apague-a em GitHub › Settings › Developer settings › Personal access tokens.

### Cadastrar um imóvel novo
Clique em **Cadastrar imóvel**, escolha **Para alugar** ou **À venda**, preencha, escolha as fotos e clique em **Salvar**. Em 1 ou 2 minutos ele aparece no site.

### Quando alugar ou vender
Na lista, desligue a chave **No site**. O imóvel sai do site, mas a ficha continua guardada.

### Painel antigo (reserva)
O Pages CMS (https://app.pagescms.org) continua funcionando e edita as mesmas fichas.

### Dicas
- **Preço:** pode digitar `1850`, `1.850` ou `1.850,50`. Vazio, o site mostra "Consulte".
- **Fotos:** prefira JPG na horizontal. O painel novo diminui as fotos pesadas sozinho.
- **Destaque:** marque nos imóveis que devem aparecer primeiro na página inicial (até 6).
- **Telefones, endereço e textos** ficam em **Dados da imobiliária**.
- Toda alteração fica registrada no GitHub. Se algo der errado, dá para voltar a versão anterior.

### Dar acesso a um funcionário
No painel antigo (Pages CMS), abra **Settings › Collaborators** e convide pelo e-mail. A pessoa recebe um link e não precisa de conta no GitHub.

---

## O que tem em cada arquivo
| Arquivo | Para que serve |
|---|---|
| `index.html` | Página inicial com busca e destaques |
| `imoveis.html` | Lista de imóveis com filtros |
| `imovel.html` | Página de cada imóvel (`imovel.html?cod=CODIGO`) |
| `empresa.html`, `contato.html` | A Imobiliária e Contato |
| `dados/imoveis.json` | Lista de imóveis (editada pelo painel) |
| `dados/config.json` | Telefones, endereço e textos (editado pelo painel) |
| `uploads/` | Fotos enviadas pelo painel |
| `painel.html` | Painel para editar os imóveis |
| `assets/` | Visual (cores, letras) e funcionamento do site |
| `.pages.yml` | Define os campos do painel |
| `CNAME` | Endereço do domínio para o GitHub Pages |
