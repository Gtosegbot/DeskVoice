# Configuração de Trunk SIP — InPhonex / VarPhonex

Este documento descreve como um tenant do DeskVoice pode configurar um trunk SIP de saída e entrada usando provedores **InPhonex** (`sip.inphonex.com`) ou **VarPhonex** (`sip.varphonex.com`).

---

## 1. Formato do Trunk SIP (InPhonex)

O provedor InPhonex utiliza autenticação por registro (register) com credenciais de usuário/senha. O padrão é:

| Campo | Valor |
|-------|-------|
| Host | `sip.inphonex.com` |
| Porta SIP | `5060` (UDP/TCP) |
| Porta RTP | `10000–20000` (UDP) |
| Username | Seu número virtual InPhonex (ex: `2324251`) |
| Secret | Sua senha da conta InPhonex |
| Fromuser | Seu número virtual InPhonex |
| Fromdomain | `sip.inphonex.com` |
| Registration String | `SEU_NUMERO:SUA_SENHA@sip.inphonex.com/SEU_DID` |
| Codecs | `ulaw, alaw, g722, gsm` |
| NAT | `no` (ou `yes` se estiver atrás de NAT) |

Exemplo de configuração Asterisk/PJSIP:

```ini
[ipx-trunk]
type = registration
outbound_auth = ipx-trunk-auth
server_uri = sip:sip.inphonex.com
client_uri = sip:SEU_NUMERO@sip.inphonex.com
retry_interval = 60

[ipx-trunk-auth]
type = auth
auth_type = userpass
username = SEU_NUMERO
password = SUA_SENHA

[ipx-endpoint]
type = endpoint
context = IPX-Incoming
allow = !all,g722,ulaw
outbound_auth = ipx-trunk-auth
aors = ipx-aor
direct_media = no
from_domain = sip.inphonex.com
from_user = SEU_NUMERO

[ipx-aor]
type = aor
contact = sip:sip.inphonex.com

[ipx-identify]
type = identify
endpoint = ipx-endpoint
match = 208.239.76.169
match = 208.239.76.177
match = 208.239.76.134
```

**Registration String:** `SEU_NUMERO:SUA_SENHA@sip.inphonex.com/SEU_DID`

---

## 2. Formato do Trunk SIP (VarPhonex)

O provedor VarPhonex segue o mesmo padrão da InPhonex:

| Campo | Valor |
|-------|-------|
| Host | `sip.varphonex.com` |
| Porta SIP | `5060` (UDP/TCP) |
| Porta RTP | `10000–20000` (UDP) |
| Username | Seu número virtual VarPhonex |
| Secret | Sua senha da conta VarPhonex |
| Fromuser | Seu número virtual VarPhonex |
| Fromdomain | `sip.varphonex.com` |
| Registration String | `SEU_NUMERO:SUA_SENHA@sip.varphonex.com` |
| Codecs | `ulaw, alaw, g729, g723, gsm` |

Exemplo de configuração Asterisk:

```ini
[varphonex]
username = SEU_NUMERO
type = peer
secret = SUA_SENHA
host = sip.varphonex.com
fromuser = SEU_NUMERO
fromdomain = sip.varphonex.com
context = from-varphonex
canreinvite = no

[sip.varphonex.com]
username = SEU_NUMERO
user = SEU_NUMERO
type = friend
insecure = very
host = sip.varphonex.com
fromdomain = sip.varphonex.com
context = from-pstn
```

**Registration String:** `SEU_NUMERO:SUA_SENHA@sip.varphonex.com`

---

## 3. Como cadastrar um trunk SIP no DeskVoice

O tenant acessa o painel do DeskVoice (`https://deskvoice.disparoseguro.com`) → **Linha telefônica** → **Adicionar outra linha**:

1. Preencha o **Usuário** com o número virtual do provedor.
2. Preencha a **Senha** com a senha da conta SIP.
3. O **Host** será `sip.inphonex.com` (InPhonex) ou `sip.varphonex.com` (VarPhonex).
4. O modo de autenticação é **register** (o DeskVoice cuida do registro automático).
5. Salve a linha. O DeskVoice cria o trunk no banco e configura o Asterisk via ARI.

### Campos obrigatórios para o banco

| Coluna | Valor |
|--------|-------|
| `organization_id` | UUID da organização do tenant |
| `name` | Nome descritivo (ex: "SIP Outbound - InPhonex") |
| `host` | `sip.inphonex.com` ou `sip.varphonex.com` |
| `username` | Número virtual do provedor |
| `secret_enc` | Senha criptografada |
| `auth_mode` | `register` |
| `caller_id_e164` | Número E.164 do trunk (ex: `+5511999998888`) |
| `status` | `configure` (aguardando validação do Asterisk) |
| `match_extra` | `[]` (endereços extras de origem, se houver) |
| `outbound_host` | Endereço de saída, se diferir do `host` |
| `inbound_allowed` | `[]` (endereços permitidos para entrada) |
| `inbound_filter` | `true` (filtro de entrada ativo) |

---

## 4. Regras Gerais para Outras Operadoras SIP

Se o tenant usar outra operadora SIP (não InPhonex/VarPhonex), seguir estas regras gerais:

1. **Host:** Usar o host SIP informado pela operadora.
2. **Auth mode:** `register` se a operadora exigir registro; `ip` se a entrega for por IP fixo.
3. **Registration String:** `USUARIO:SENHA@HOST/DID` (formato padrão SIP).
4. **Portas:** SIP em `5060` UDP/TCP; RTP em `10000–20000` UDP.
5. **Firewall:** Liberar UDP `5060` e UDP `10000–20000` para o IP do Asterisk.
6. **Codecs:** Pelo menos `ulaw` e `alaw` (obrigatórios para compatibilidade).

---

## 5. WhatsApp — Entrada e Saída (Callcenter)

Ambas as plataformas (`calls.disparoseguro.com` e `deskvoice.disparoseguro.com`) possuem capacidades de callcenter de WhatsApp:

### Para Entrada (receber ligações WhatsApp)
- Parear o número via QR Code no painel do DeskVoice (`Configurações → WhatsApp`).
- O número pareado fica disponível para receber ligações de entrada via WhatsApp.
- O evento de chamada entra pelo processo de voz (`ds_restore_wacalls`) e é registrado no banco DeskVoice.

### Para Saída (fazer ligações WhatsApp)
- O agente inicia uma ligação de saída selecionando o número WhatsApp pareado como origem.
- A chamada sai pelo protocolo WhatsApp (não SIP), via WaCalls/AstraCalls.
- Não é necessário trunk SIP para WhatsApp de saída.

### Número de teste autorizado
O número `+5511951947025` está cadastrado como contato e lead no CRM (`Disparo Seguro`) e como sessão WhatsApp no DeskVoice (status `disconnected` aguardando pareamento via QR Code).

---

## 6. Portas de Rede

| Serviço | Porta | Protocolo | Destino |
|---------|-------|-----------|---------|
| SIP InPhonex/VarPhonex | 5060 | UDP/TCP | `sip.inphonex.com` / `sip.varphonex.com` |
| RTP (áudio) | 10000–20000 | UDP | Asterisk local (`deskvoice-asterisk-1`) |
| WaCalls (WhatsApp) | 3210 | TCP | `calls.disparoseguro.com` |
| DeskVoice Panel | 3020 | TCP | `deskvoice.disparoseguro.com` |
| DeskVoice Voice | 8090 / 9092 | TCP/UDP | `deskvoice.disparoseguro.com` |

---

## 7. Troubleshooting

| Problema | Causa provável | Solução |
|----------|---------------|---------|
| `404 No Endpoints found` | Asterisk não tem endpoint PJSIP configurado para o trunk | Verificar se o trunk foi criado no banco com `auth_mode = register` e se o Asterisk foi recarregado via ARI |
| `401 Unauthorized` | Senha ou usuário incorretos | Conferir `username` e `secret_enc` no trunk |
| `No registration` | Registration String incorreta | Verificar formato `USUARIO:SENHA@HOST/DID` |
| Áudio unidirecional | Firewall bloqueando RTP | Liberar UDP `10000–20000` no servidor do Asterisk |

---

**Referências:**
- [InPhonex Trixbox Configuration](https://www.inphonex.com/support/trixbox-configuration.php)
- [InPhonex Sample Asterisk Config v22](http://www.inphonex.com/support/sample-asterisk-configuration-v22.php)
- [VarPhonex Trixbox Configuration](https://varphonex.com/trixbox.shtml)
- [VarPhonex Asterisk Config](https://varphonex.com/asterisk-config.shtml)
