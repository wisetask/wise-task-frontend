import{f as m,e as S,p as k,g as w}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-DaRWoYvJ.js";import{A as b}from"./index-BtZYckmZ.js";const y=18,D=44,_=260,v=170,$=54,A=26;function X(t){if(t.vertices.length===0)return{x:0,y:0,width:_,height:v};let s=t.vertices[0].x,n=s,o=t.vertices[0].y,e=o;for(const c of t.vertices)s=Math.min(s,c.x),n=Math.max(n,c.x),o=Math.min(o,c.y),e=Math.max(e,c.y);for(const c of t.edges)if(c.source===c.target)for(const f of t.vertices)f.id===c.source&&(o=Math.min(o,f.y-$));const r=Math.max(n-s+D*2,_),a=Math.max(e-o+D*2,v),d=(s+n)/2,u=(o+e)/2;return{x:Math.round(d-r/2),y:Math.round(u-a/2),width:Math.round(r),height:Math.round(a)}}function i(t){return Math.round(t*10)/10}function C(t){const s=t.x,n=t.y-y+2;return"M"+i(s-9)+" "+i(n)+" C"+i(s-34)+" "+i(n-48)+" "+i(s+34)+" "+i(n-48)+" "+i(s+9)+" "+i(n)}function Y(t){const s={};for(const o of t.edges)s[o.source+">"+o.target]=!0;const n=[];for(const o of t.edges){const e=m(t,o.source),r=m(t,o.target);if(!e||!r)continue;const a=S(o);if(e.id===r.id){n.push({id:o.id,source:e.id,target:r.id,path:C(e),text:a,textX:e.x,textY:e.y-y-40});continue}const d=r.x-e.x,u=r.y-e.y,c=Math.max(Math.sqrt(d*d+u*u),1),f=-u/c,T=d/c;let x=0;t.isDirected&&s[o.target+">"+o.source]&&(x=A);const p=(e.x+r.x)/2+f*x,M=(e.y+r.y)/2+T*x;let I=r.x,E=r.y;if(t.isDirected){const h=r.x-p,g=r.y-M,G=Math.max(Math.sqrt(h*h+g*g),1);I=r.x-h/G*(y+3),E=r.y-g/G*(y+3)}let l="M"+i(e.x)+" "+i(e.y);if(x===0)l=l+" L"+i(I)+" "+i(E);else{const h=p*2-(e.x+r.x)/2,g=M*2-(e.y+r.y)/2;l=l+" Q"+i(h)+" "+i(g)+" "+i(I)+" "+i(E)}n.push({id:o.id,source:e.id,target:r.id,path:l,text:a,textX:i(p),textY:i(M)})}return n}function q(t){const s=t.vertices.length,n=t.edges.length,o=[s+" "+k(s,"вершина","вершины","вершин"),n+" "+k(n,"ребро","ребра","рёбер"),t.isDirected?"ориентированный":"неориентированный"];for(const e of t.edges)if(e.weight!==0){o.push("взвешенный");break}return o}function L(t,s){const n={};n[s]=!0;const o=w(t).get(s)??[];for(const e of o)n[e]=!0;return n}function V(t,s){const n=m(t,s);if(!n)return"";const o=w(t).get(s)??[],e=[],r={};for(const d of o){const u=m(t,d);u&&d!==s&&!r[d]&&(r[d]=!0,e.push(u.label===""?"?":u.label))}let a="Вершина "+(n.label===""?"без имени":n.label);return e.length===0?a+": соседей нет":(a=a+": соседи "+e.join(", "),a)}function W(t){return Math.min(t*45,900)+200+"ms"}function H(t){return Math.min(t*35,700)+"ms"}const z=b(`
  query GetTaskGraph($id: ID!) {
    getTask(id: $id) {
      __typename
      id
      ... on TaskGraph {
        graph {
          id
          isDirect
          vertexList {
            id
            weight
            label
            xCoordinate
            yCoordinate
            color
          }
          edgeList {
            source
            target
            weight
            label
            color
          }
        }
      }
    }
  }
`),N=b(`
  query GetTaskAttempts($taskId: String!, $authorId: String!, $pageSize: Int!) {
    getAllTaskSolutions(
      request: {
        taskId: $taskId
        authorId: $authorId
        pagination: { page: 0, pageSize: $pageSize }
      }
    ) {
      items {
        id
        isCorrect
      }
    }
  }
`),Q=b(`
  query GetAttemptGraph($id: ID!) {
    getTaskSolution(id: $id) {
      __typename
      id
      ... on SolutionGraph {
        graphs {
          id
          isDirect
          vertexList {
            id
            weight
            label
            xCoordinate
            yCoordinate
            color
          }
          edgeList {
            source
            target
            weight
            label
            color
          }
        }
      }
    }
  }
`);export{z as G,y as P,Y as a,W as b,L as c,H as d,Q as e,N as f,q as g,X as p,V as v};
