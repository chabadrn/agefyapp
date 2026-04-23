// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCF2X8FERUav-qwNIcTU012SVjI4ghcLmo",
  authDomain: "agefyapp.firebaseapp.com",
  projectId: "agefyapp",
  storageBucket: "agefyapp.firebasestorage.app",
  messagingSenderId: "461189421792",
  appId: "1:461189421792:web:a2780a75ac7713f5864e85",
  measurementId: "G-S06YHN7579"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);