import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import emailjs from '@emailjs/browser';

emailjs.init("pUilQzm2u7OWsq4Vc"); // Replace with your EmailJS Public Key

createRoot(document.getElementById("root")!).render(<App />);
