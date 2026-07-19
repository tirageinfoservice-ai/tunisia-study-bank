const CACHE_NAME = 'tunisia-study-bank-v1';
const urlsToCache = [
  '/',
  '/index.html',
  'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css'
];

// Install - cache assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())
  );
});

// Activate - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch - serve from cache or network
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached version or fetch from network
        if (response) return response;
        return fetch(event.request)
          .then(networkResponse => {
            // Cache new requests
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseToCache);
            });
            return networkResponse;
          })
          .catch(() => {
            // Offline fallback for HTML pages
            if (event.request.mode === 'navigate') {
              return caches.match('/');
            }
          });
      })
  );
});

// Background sync for uploads (when connection returns)
self.addEventListener('sync', event => {
  if (event.tag === 'upload-file') {
    event.waitUntil(handleUploadSync());
  }
});

async function handleUploadSync() {
  // Will retry failed uploads when connection returns
  const uploads = await getPendingUploads();
  for (const upload of uploads) {
    try {
      await fetch('/api/upload', {
        method: 'POST',
        body: upload.data
      });
      await removePendingUpload(upload.id);
    } catch (e) {
      console.log('Upload failed, will retry later');
    }
  }
}

// Helper functions (would connect to IndexedDB in real app)
function getPendingUploads() {
  return Promise.resolve([]);
}
function removePendingUpload(id) {
  return Promise.resolve();
}
