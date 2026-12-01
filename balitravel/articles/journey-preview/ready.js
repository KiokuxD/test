const params = new URLSearchParams(location.search);
const token = params.get('token'), place = params.get('place');
const status = document.getElementById('status');
if (window.opener && token && place === 'wind') {
  window.opener.postMessage({type:'balitravel:article-ready',place,token},location.origin);
  status.textContent = 'The demo is ready. You can return to the map tab.';
} else status.textContent = 'Open this page from the location marker on the map to test the loading confirmation.';
document.getElementById('return').addEventListener('click', () => {
  if (window.opener) { window.opener.focus(); window.close(); }
});
