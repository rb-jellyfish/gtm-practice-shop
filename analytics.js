// Runs before GTM. Sets the consent default, then loads the container.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }

window.Shop = {
  read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; } },
  save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} },
  validId: id => /^GTM-[A-Z0-9]{4,12}$/.test(id),
  // Every shop event goes through here, so the panel can show it.
  push(event) {
    if (event.ecommerce) dataLayer.push({ ecommerce: null }); // clear the last ecommerce block
    dataLayer.push(event);
    document.dispatchEvent(new CustomEvent('shop:push', { detail: JSON.parse(JSON.stringify(event)) }));
  }
};

Shop.consent = Shop.read('shop_consent', 'denied');
gtag('consent', 'default', {
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  analytics_storage: Shop.consent
});

Shop.gtmId = Shop.read('shop_gtm', '') || window.SHOP_CONFIG.gtmId;
if (Shop.validId(Shop.gtmId)) {
  dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + Shop.gtmId;
  s.onload = () => { Shop.gtmLoaded = true; document.dispatchEvent(new Event('shop:gtm')); };
  s.onerror = () => { Shop.gtmLoaded = false; document.dispatchEvent(new Event('shop:gtm')); };
  document.head.append(s);
}
