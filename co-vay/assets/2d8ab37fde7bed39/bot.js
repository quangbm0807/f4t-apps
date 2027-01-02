importScripts(`./rules.js${self.location.search}`),self.onmessage=s=>{const{id:e,g:l,lv:t}=s.data;self.postMessage({id:e,m:self.RULES.best(l,t)})};
