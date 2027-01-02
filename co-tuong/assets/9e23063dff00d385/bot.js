importScripts(`./search.js${self.location.search}`,`./rules.js${self.location.search}`),self.onmessage=s=>{const{id:e,g:a,lv:l}=s.data;self.postMessage({id:e,m:self.RULES.best(a,l)})};
