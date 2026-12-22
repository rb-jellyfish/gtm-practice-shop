{
const $ = id => document.getElementById(id), money = n => '$' + n.toFixed(2);
const PRODUCTS = [
  { id: 'SKU-10482', name: 'Linen shirt', variant: 'Navy / M', category: 'Clothing', price: 89.95, colour: '#34506F', shape: 'M30 22 44 14q6 7 12 0l14 8 12 16-11 8-5-6v46H34V40l-5 6-11-8z' },
  { id: 'SKU-20115', name: 'Canvas tote', variant: 'Natural', category: 'Bags', price: 35, colour: '#A27B3F', shape: 'M24 38h52l6 48H18zM36 38V28q0-14 14-14t14 14v10h-6V28q0-8-8-8t-8 8v10z' },
  { id: 'SKU-30967', name: 'Enamel mug', variant: 'White', category: 'Homewares', price: 18.5, colour: '#7A3E35', shape: 'M22 26h44v10h6q12 0 12 14T72 64h-6v14q0 6-6 6H28q-6 0-6-6zM66 44v12h5q5 0 5-6t-5-6z' }
];
let cart = Shop.read('shop_cart', []).filter(l => PRODUCTS.some(p => p.id === l.id) && l.qty > 0);
const faults = () => new Set([...document.querySelectorAll('[data-fault]:checked')].map(i => i.dataset.fault));
const find = id => PRODUCTS.find(p => p.id === id);
const item = (p, quantity = 1) => ({ item_id: p.id, item_name: p.name, item_variant: p.variant, item_category: p.category, price: p.price, quantity });
const round = n => Math.round(n * 100) / 100;
const total = () => round(cart.reduce((s, l) => s + find(l.id).price * l.qty, 0));
const cartItems = () => cart.map(l => item(find(l.id), l.qty));
const pic = p => `<svg viewBox="0 0 100 100" role="img" aria-label="${p.name}"><rect width="100" height="100" fill="#EDF1F6"/><path d="${p.shape}" fill="${p.colour}" fill-rule="evenodd"/></svg>`;
const saveCart = () => { Shop.save('shop_cart', cart); $('count').textContent = cart.reduce((s, l) => s + l.qty, 0); };

function addToCart(p) {
  const f = faults();
  const ecommerce = { currency: 'AUD', value: f.has('text') ? String(p.price) : p.price, items: [item(p)] };
  const event = f.has('name') ? 'addToCart' : 'add_to_cart';
  if (f.has('path')) dataLayer.push({ ecommerce: undefined }); // so Block C cannot pick up the last product's value
  Shop.push(f.has('path') ? { event, ...ecommerce } : { event, ecommerce });
  const line = cart.find(l => l.id === p.id);
  line ? line.qty++ : cart.push({ id: p.id, qty: 1 });
  saveCart();
  $('added').innerHTML = 'Added. <a href="#cart">View cart</a>';
}

const views = {
  home() {
    $('view').innerHTML = '<h1>Products</h1><div class="grid">' + PRODUCTS.map(p =>
      `<a class="card" href="#product-${p.id}">${pic(p)}<b>${p.name}</b><span>${money(p.price)}</span></a>`).join('') + '</div>';
    Shop.push({ event: 'view_item_list', ecommerce: { item_list_name: 'All products', items: PRODUCTS.map(p => item(p)) } });
  },
  product(p) {
    $('view').innerHTML = `<div class="pdp">${pic(p)}<div><h1>${p.name}</h1><p class="price">${money(p.price)}</p><p>${p.variant}<br>SKU: ${p.id}</p><button class="go" id="add">Add to cart</button><p id="added" role="status"></p></div></div>`;
    $('add').onclick = () => addToCart(p);
    Shop.push({ event: 'view_item', ecommerce: { currency: 'AUD', value: p.price, items: [item(p)] } });
  },
  cart(silent) {
    $('view').innerHTML = '<h1>Cart</h1>' + (cart.length ? cart.map(l => { const p = find(l.id);
      return `<div class="line"><span>${p.name}<br><small>Quantity ${l.qty}</small></span><b>${money(p.price * l.qty)}</b><button type="button" data-remove="${p.id}">Remove</button></div>`; }).join('') +
      `<p class="price">Total ${money(total())}</p><a class="btn go" href="#checkout">Checkout</a>` : '<p>Your cart is empty.</p><a class="btn" href="#home">See products</a>');
    document.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
      const l = cart.find(x => x.id === b.dataset.remove), p = find(l.id);
      cart = cart.filter(x => x !== l); saveCart();
      Shop.push({ event: 'remove_from_cart', ecommerce: { currency: 'AUD', value: round(p.price * l.qty), items: [item(p, l.qty)] } });
      views.cart(true);
    });
    if (cart.length && !silent) Shop.push({ event: 'view_cart', ecommerce: { currency: 'AUD', value: total(), items: cartItems() } });
  },
  checkout() {
    if (!cart.length) return views.cart();
    $('view').innerHTML = `<h1>Checkout</h1><p>There is nothing to fill in. This button makes a test order.</p><p class="price">Total ${money(total())}</p><button class="go" id="buy">Place test order</button>`;
    Shop.push({ event: 'begin_checkout', ecommerce: { currency: 'AUD', value: total(), items: cartItems() } });
    $('buy').onclick = () => {
      const id = 'TEST-' + Date.now(), value = total(), items = cartItems();
      cart = []; saveCart();
      $('view').innerHTML = `<h1>Test order placed</h1><p>Order number: ${id}</p><a class="btn" href="#home">Start again</a>`;
      Shop.push({ event: 'purchase', ecommerce: { transaction_id: id, currency: 'AUD', value, items } });
    };
  }
};
function route() {
  const h = location.hash.slice(1), p = find(h.replace('product-', '')), name = p ? 'product' : (h === 'cart' || h === 'checkout') ? h : 'home';
  document.title = (p ? p.name : { home: 'Products', cart: 'Cart', checkout: 'Checkout' }[name]) + ' | Practice shop';
  Shop.push({ event: 'virtual_page_view', page_title: document.title, page_path: '/' + (h || 'home') });
  views[name](p);
}

// Tracking panel
document.addEventListener('shop:push', e => {
  const d = document.createElement('details'), s = document.createElement('summary'), pre = document.createElement('pre');
  s.textContent = e.detail.event; pre.textContent = JSON.stringify(e.detail, null, 2);
  d.append(s, pre); d.open = /cart$/i.test(e.detail.event); $('log').prepend(d);
});
$('clear').onclick = () => $('log').replaceChildren();
const gtmState = () => { $('gtmState').textContent = !Shop.gtmId ? 'No container loaded. The data layer still works.' :
  Shop.gtmLoaded ? Shop.gtmId + ' is loaded.' : Shop.gtmLoaded === false ? Shop.gtmId + ' did not load. Check that the ID is right, a version is published, and no ad blocker is on.' : 'Loading ' + Shop.gtmId + '…'; };
document.addEventListener('shop:gtm', gtmState);
$('gtmId').value = Shop.gtmId;
$('gtmForm').onsubmit = e => {
  e.preventDefault();
  const id = $('gtmId').value.trim().toUpperCase();
  if (id && !Shop.validId(id)) { $('gtmState').textContent = 'Enter an ID that looks like GTM-XXXXXXX.'; return; }
  Shop.save('shop_gtm', id); location.reload();
};
const consentText = () => { $('consentOpen').textContent = 'Consent: ' + (Shop.consent === 'granted' ? 'allowed' : 'denied'); $('consentNow').textContent = 'Analytics storage is ' + Shop.consent + '. Ad storage stays denied.'; };
$('consentOpen').onclick = () => $('consent').showModal();
$('consent').querySelector('form').onsubmit = e => {
  const v = e.submitter && e.submitter.value;
  if (v !== 'granted' && v !== 'denied') return;
  Shop.consent = v; Shop.save('shop_consent', v);
  gtag('consent', 'update', { analytics_storage: v });
  Shop.push({ event: 'consent_update', analytics_consent: v }); consentText();
};
consentText(); gtmState(); saveCart();
addEventListener('hashchange', () => { route(); $('view').focus(); });
route();
}
