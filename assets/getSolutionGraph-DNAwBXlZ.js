import{f as y,e as S,p as D,g as w}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-Cd5I39VA.js";import{v as $}from"./statistics-BjirVx3t.js";import{A as b}from"./index-DZ-kdwaq.js";const m=18,k=44,v=260,_=170,A=54,C=26;function q(t){if(t.vertices.length===0)return{x:0,y:0,width:v,height:_};let n=t.vertices[0].x,s=n,o=t.vertices[0].y,e=o;for(const c of t.vertices)n=Math.min(n,c.x),s=Math.max(s,c.x),o=Math.min(o,c.y),e=Math.max(e,c.y);for(const c of t.edges)if(c.source===c.target)for(const f of t.vertices)f.id===c.source&&(o=Math.min(o,f.y-A));const r=Math.max(s-n+k*2,v),u=Math.max(e-o+k*2,_),a=(n+s)/2,d=(o+e)/2;return{x:Math.round(a-r/2),y:Math.round(d-u/2),width:Math.round(r),height:Math.round(u)}}function i(t){return Math.round(t*10)/10}function P(t){const n=t.x,s=t.y-m+2;return"M"+i(n-9)+" "+i(s)+" C"+i(n-34)+" "+i(s-48)+" "+i(n+34)+" "+i(s-48)+" "+i(n+9)+" "+i(s)}function L(t){const n={};for(const o of t.edges)n[o.source+">"+o.target]=!0;const s=[];for(const o of t.edges){const e=y(t,o.source),r=y(t,o.target);if(!e||!r)continue;const u=S(o);if(e.id===r.id){s.push({id:o.id,source:e.id,target:r.id,path:P(e),text:u,textX:e.x,textY:e.y-m-40});continue}const a=r.x-e.x,d=r.y-e.y,c=Math.max(Math.sqrt(a*a+d*d),1),f=-d/c,T=a/c;let x=0;t.isDirected&&n[o.target+">"+o.source]&&(x=C);const p=(e.x+r.x)/2+f*x,M=(e.y+r.y)/2+T*x;let I=r.x,E=r.y;if(t.isDirected){const h=r.x-p,g=r.y-M,G=Math.max(Math.sqrt(h*h+g*g),1);I=r.x-h/G*(m+3),E=r.y-g/G*(m+3)}let l="M"+i(e.x)+" "+i(e.y);if(x===0)l=l+" L"+i(I)+" "+i(E);else{const h=p*2-(e.x+r.x)/2,g=M*2-(e.y+r.y)/2;l=l+" Q"+i(h)+" "+i(g)+" "+i(I)+" "+i(E)}s.push({id:o.id,source:e.id,target:r.id,path:l,text:u,textX:i(p),textY:i(M)})}return s}function V(t){const n=t.vertices.length,s=t.edges.length,o=[n+" "+D(n,"вершина","вершины","вершин"),s+" "+D(s,"ребро","ребра","рёбер"),t.isDirected?"ориентированный":"неориентированный"];for(const e of t.edges)if(e.weight!==0){o.push("взвешенный");break}return o}function W(t,n){const s={};s[n]=!0;const o=w(t).get(n)??[];for(const e of o)s[e]=!0;return s}function H(t,n){const s=y(t,n);if(!s)return"";const o=$(t,n),e=w(t).get(n)??[],r=[],u={};for(const d of e){const c=y(t,d);c&&d!==n&&!u[d]&&(u[d]=!0,r.push(c.label===""?"?":c.label))}let a="Вершина "+(s.label===""?"без имени":s.label)+": степень "+o;return r.length===0?a+", соседей нет":(a=a+", соседи "+r.join(", "),a)}function z(t){return Math.min(t*45,900)+200+"ms"}function N(t){return Math.min(t*35,700)+"ms"}const Q=b(`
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
`),O=b(`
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
`),U=b(`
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
`);export{Q as G,m as P,L as a,z as b,W as c,N as d,U as e,O as f,V as g,q as p,H as v};
