// Testes da edição de serviço na prévia grátis — `node scripts/test-preview-edit.mjs`.
import { cleanPreviewEdit } from '../src/lib/preview-edit.ts';

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
  if (!ok) failures += 1;
}
const base = { id: 'x', title: ' Volume   Russo ', price: 199.999, price_from: true, duration_minutes: 90, active: true };
const edit = (patch) => cleanPreviewEdit({ ...base, ...patch });

const good = edit({});
check('limpa espaços e arredonda centavos', good.ok && good.edit.title === 'Volume Russo' && good.edit.price === 200);
check('sem preço = sob consulta, sem "a partir de"', (() => { const r = edit({ price: null }); return r.ok && r.edit.price === null && r.edit.price_from === false; })());
check('esconder o serviço', (() => { const r = edit({ active: false }); return r.ok && r.edit.active === false; })());
check('campo a mais é descartado', (() => { const r = edit({ studio_id: 'outro', image_url: 'x' }); return r.ok && !('studio_id' in r.edit) && !('image_url' in r.edit); })());
check('recusa nome vazio', !edit({ title: ' ' }).ok);
check('recusa nome longo', !edit({ title: 'a'.repeat(81) }).ok);
check('recusa link no nome', !edit({ title: 'veja www.site.com' }).ok);
check('recusa preço negativo, enorme ou texto', [-1, 1e9, '10', NaN].every((price) => !edit({ price }).ok));
check('recusa duração fora da faixa', [0, 4, 721, 30.5, null].every((duration_minutes) => !edit({ duration_minutes }).ok));
check('aceita opções', edit({ variations: [{ id: 'v', price: 70, duration_minutes: 60 }] }).ok);
check('recusa opção inválida', !edit({ variations: [{ id: 'v', price: -5, duration_minutes: 60 }] }).ok);
check('recusa corpo vazio', !cleanPreviewEdit(null).ok);

console.log(failures ? `\n${failures} caso(s) falharam.` : '\nTodos os casos passaram.');
process.exit(failures ? 1 : 0);
