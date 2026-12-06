// System 6 — verifies the SHIPPED math in index.html against reference values.
// Run: node tests/greeks.test.mjs
import extract from './extract.mjs';
const M = await import('data:text/javascript,' + encodeURIComponent(extract));
const { bsm, liqPrice, positionCheck, leverageStress, mmRate } = M;

let pass=0, fail=0;
const near=(a,b,eps=1e-3)=>Math.abs(a-b)<=eps;
function t(name, got, exp, eps){ const ok=near(got,exp,eps??1e-3);
  console.log(`${ok?'✓':'✗'} ${name}  got=${(+got).toFixed(5)} exp=${exp}`); ok?pass++:fail++; }

// --- Reference case: S=100,K=100,T=1,r=5%,q=0,σ=20% (Hull / research report) ---
const c = bsm(100,100,1,0.05,0.20,'call',0);
const p = bsm(100,100,1,0.05,0.20,'put',0);
t('Call price',   c.price, 10.4506, 1e-3);
t('Put price',    p.price, 5.5735, 1e-3);
t('Delta call',   c.delta, 0.6368, 1e-3);
t('Delta put',    p.delta, -0.3632, 1e-3);
t('Gamma',        c.gamma, 0.018762, 1e-5);
t('Vega (raw)',   c.vega, 37.524, 1e-2);
t('Theta/yr call',c.theta, -6.414, 1e-2);
t('Rho call',     c.rho, 53.232, 1e-2);

// --- Put-call parity: C + K e^-rT = P + S e^-qT ---
const lhs = c.price + 100*Math.exp(-0.05*1), rhs = p.price + 100*Math.exp(0);
t('Put-Call-Parität', lhs, rhs, 1e-6);

// --- Greeks additivity / symmetry sanity: Γ_call == Γ_put ---
t('Gamma call==put', c.gamma, p.gamma, 1e-12);
t('Vega call==put',  c.vega, p.vega, 1e-9);

// --- Leverage stress: 100€ margin, 10x, -5% move ---
const ls = leverageStress(100, 10, -0.05);
t('Notional 100x10', ls.notional, 1000, 1e-9);
t('P&L -5%@10x', ls.pnl, -50, 1e-9);
t('Totalverlust ab (Betrag)', Math.abs(ls.wipeoutMove), 0.10, 1e-9); // = 1/Hebel

// --- Liquidation price sanity: long, entry 100, below entry; short above ---
const lpLong  = liqPrice(100, 1, 1, 100/10, 50);   // size1, side long, margin=notional/lev
const lpShort = liqPrice(100, 1, -1, 100/10, 50);
t('Liq long < entry', lpLong < 100 ? 1:0, 1, 0);
t('Liq short > entry', lpShort > 100 ? 1:0, 1, 0);

// --- Edge cases: expiry intrinsic & invalid inputs rejected ---
let threw=false; try{ bsm(-1,100,1,0.05,0.2,'call'); }catch{ threw=true; }
t('Rejects S<=0', threw?1:0, 1, 0);
threw=false; try{ bsm(100,100,0,0.05,0.2,'call'); }catch{ threw=true; }
t('Rejects T=0', threw?1:0, 1, 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail? 1 : 0);
