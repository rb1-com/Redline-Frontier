import {attach} from './server/rooms.js';
export default {base:'./',server:{port:5180,strictPort:true},plugins:[{name:'rooms',configureServer(s){attach(s.httpServer)}}],build:{target:'esnext',chunkSizeWarningLimit:2000}}
