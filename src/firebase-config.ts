// Dati dell'app web nel progetto Firebase (Impostazioni progetto > Le tue app).
// Non sono segreti: a proteggere i testi sono le regole in firestore.rules.
// Finché resta null, Calamus lavora solo sul dispositivo.
export const config: null | {
  apiKey: string; authDomain: string; projectId: string; appId: string;
  storageBucket?: string; messagingSenderId?: string;
} = null;
