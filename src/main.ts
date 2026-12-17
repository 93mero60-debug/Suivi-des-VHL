import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });

// Demande au navigateur de ne pas effacer les données locales (important sur iPhone/Safari).
navigator.storage?.persist?.();
