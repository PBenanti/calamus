// Dati dell'app web nel progetto Firebase (Impostazioni progetto > Le tue app).
// Non sono segreti: a proteggere i testi sono le regole in firestore.rules.
// Con null al posto dei dati, Calamus lavora solo sul dispositivo.
// Analytics non è usato: nessun dato d'uso lascia l'app.
export const config: null | {
  apiKey: string; authDomain: string; projectId: string; appId: string;
  storageBucket?: string; messagingSenderId?: string;
} = {
  apiKey: 'AIzaSyDaAtCOWGgsH5uvHddX5BaYIGVCXW9NlrI',
  authDomain: 'calamus-e7f72.firebaseapp.com',
  projectId: 'calamus-e7f72',
  storageBucket: 'calamus-e7f72.firebasestorage.app',
  messagingSenderId: '714414086947',
  appId: '1:714414086947:web:086c9ffd7e117e0ee94a96',
};
