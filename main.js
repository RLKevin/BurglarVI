import { mount } from 'svelte';
import App from './App.svelte';
import 'leaflet/dist/leaflet.css';
import './app.css';

mount(App,{target:document.getElementById('app')});
if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline setup:',error.message));
}
