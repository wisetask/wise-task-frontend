import{A as y,W as U,S as ee,a2 as te,r as F,V as re,a3 as ae,d as M,p as C,a1 as ie,P as ne,w as L,b as x,f as n,a as m,t as h,c,m as $,o as s,R as oe,_ as O,v as se,i as _,n as le,e as b,j as G,F as S,y as q,U as D,L as E,a4 as V}from"./index-DXF-aFNo.js";import{U as ue}from"./UiCheckbox-CPN65Gce.js";import{U as ce}from"./UiTextField-Bjfi-0hu.js";import{p as A}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-DmaunKp-.js";import"./getSolutionGraph-CFcGnjcJ.js";import{G as P}from"./GraphMiniature-CmDnyKqF.js";import{f as de}from"./backendFormat-DdN_zDxv.js";import{l as me}from"./GraphCanvas-fDY3Kr6k.js";function j(e,t){return t}const Q=2147483647;function z(){return{name:"",mine:!1,direction:"all",vertices:null,pages:1}}function B(e){if(typeof e!="string"||e==="")return null;for(const a of e)if(a<"0"||a>"9")return null;const t=Number(e);return t>Q?null:t}function Qe(e){const t=z();return typeof e.name=="string"&&(t.name=e.name.trim()),t.mine=e.mine==="1",(e.direction==="directed"||e.direction==="undirected")&&(t.direction=e.direction),t.vertices=B(e.vertices),t.pages=Math.max(1,B(e.pages)??1),t}function ze(e){const t={};return e.name!==""&&(t.name=e.name),e.mine&&(t.mine="1"),e.direction!=="all"&&(t.direction=e.direction),e.vertices!==null&&(t.vertices=String(e.vertices)),e.pages>1&&(t.pages=String(e.pages)),t}function pe(e){return e.name!==""||e.mine||e.direction!=="all"||e.vertices!==null}const R=100;function fe(e,t){const a=e*(e-1);return t?a:a/2}function Xe(e,t,a){if(!Number.isInteger(e)||e<1||e>R)return"Введите целое число вершин от 1 до "+R+".";const u=fe(e,a);return!Number.isInteger(t)||t<0||t>u?"Введите целое число рёбер от 0 до "+u+".":""}function ge(e){if(e.vertices.length<2)return e;const t=e.vertices[0];return e.vertices.every(a=>a.x===t.x&&a.y===t.y)?me(e):e}const ve=y(`
  fragment LibraryGraphFields on Graph {
    id
    vertexCount
    edgeCount
    author {
      id
      firstName
      lastName
    }
    ...LibraryGraphStructure
  }
`),ye=y(`
  fragment LibraryGraphStructure on Graph {
    name
    isDirect
    vertexList {
      id
      label
      weight
      xCoordinate
      yCoordinate
      color
    }
    edgeList {
      source
      target
      label
      weight
      color
    }
  }
`),he=y(`
  query GetLibraryGraphs($request: GetAllGraphsRequestInput!) {
    getAllGraphs(request: $request) {
      items {
        ...LibraryGraphFields
      }
      pagination {
        hasNext
      }
    }
  }
`),be=y(`
  query GetLibraryGraph($id: ID!) {
    getGraphById(id: $id) {
      ...LibraryGraphFields
    }
  }
`),He=y(`
  mutation CreateLibraryGraph($graph: GraphInput!) {
    createGraph(graph: $graph) {
      id
    }
  }
`),Je=y(`
  mutation GenerateLibraryGraph($request: GenerateGraphRequest!) {
    generateGraph(generateGraphRequest: $request) {
      ...LibraryGraphStructure
    }
  }
`),Ke=y(`
  mutation DeleteLibraryGraph($id: ID!) {
    deleteGraph(id: $id)
  }
`);function X(e){const t=j(ve,e),a=Ge(t);let u="";return t.author&&(u=[t.author.firstName,t.author.lastName].join(" ").trim()),{id:t.id,title:a.name.trim()||"Без названия",authorId:t.author?.id??null,authorName:u||"Автор неизвестен",vertexCount:t.vertexCount,edgeCount:t.edgeCount,graph:a}}function Ge(e){const t=j(ye,e);return ge(de(t).graph)}async function We(e){try{const a=(await U.query({query:be,variables:{id:e},fetchPolicy:"no-cache"})).data.getGraphById;return a?X(a):null}catch(t){if(t instanceof ee&&t.graphQLErrors.some(a=>a.extensions?.classification==="NOT_FOUND"||a.extensions?.code==="NOT_FOUND"))return null;throw t}}const H=24;function ke(){const e=re([]),t=F(!1),a=F(!1),u=F(!0);let i=0,o=0;ae(()=>{o=o+1});async function f(p,N,T){o=o+1;const k=o;T&&(e.value=[],i=0,u.value=!0),a.value=!1,t.value=!0;let I;p.mine&&(I=N);let g;p.direction!=="all"&&(g=p.direction==="directed");try{for(;i<p.pages&&u.value;){const v=await U.query({query:he,variables:{request:{pagination:{page:i,pageSize:H},filter:{isNamed:!0,name:p.name||void 0,authorId:I,vertexCount:p.vertices??void 0,isDirect:g}}},fetchPolicy:"no-cache"});if(k!==o)return;const w=v.data.getAllGraphs;e.value=e.value.concat((w.items??[]).map(X)),u.value=w.pagination?.hasNext===!0,i=i+1}}catch{k===o&&(a.value=!0)}finally{k===o&&(t.value=!1)}}return te({items:e,loading:t,failed:a,hasNext:u,load:f})}const Ce={class:"library-card__title"},Le={key:0},xe={key:1},Ne=M({__name:"LibraryGraphCard",props:{item:{},picker:{type:Boolean}},emits:["select"],setup(e,{emit:t}){const a=e,u=t,i=$(()=>a.picker?{component:"button",attributes:{type:"button"}}:{component:oe,attributes:{to:{name:"graph",params:{id:a.item.id}}}});function o(){a.picker&&u("select",a.item)}return(f,p)=>(s(),C(ie(i.value.component),ne({class:"library-card"},i.value.attributes,{onClick:o}),{default:L(()=>[x(n(P),{class:"library-card__picture",graph:e.item.graph},null,8,["graph"]),m("strong",Ce,h(e.item.title),1),m("span",null,h(e.item.vertexCount)+" "+h(n(A)(e.item.vertexCount,"вершина","вершины","вершин"))+", "+h(e.item.edgeCount)+" "+h(n(A)(e.item.edgeCount,"ребро","ребра","рёбер")),1),e.item.graph.isDirected?(s(),c("span",Le,"Ориентированный")):(s(),c("span",xe,"Неориентированный")),m("span",null,h(e.item.authorName),1)]),_:1},16))}}),Ie=O(Ne,[["__scopeId","data-v-03c9c192"]]),we={class:"library-catalog","aria-label":"Каталог графов"},Se={class:"library-catalog__filters"},De=["for"],Fe=["id","value"],$e=["for"],Te=["id","max","value"],Be=["aria-busy"],_e={key:1,class:"library-catalog__status"},qe={key:2,class:"library-catalog__status",role:"status"},Ee=M({__name:"GraphLibraryCatalog",props:E({userId:{},picker:{type:Boolean},canCreate:{type:Boolean}},{modelValue:{required:!0},modelModifiers:{}}),emits:E(["select"],["update:modelValue"]),setup(e,{emit:t}){const a=e,u=t,i=se(e,"modelValue"),o=ke(),f=F(i.value.name),p=V(),N=V(),T=$(()=>pe(i.value)),k=$(()=>{let l;return i.value.mine&&(l=a.userId),JSON.stringify([i.value.name,i.value.mine,i.value.direction,i.value.vertices,l])}),I=$(()=>o.loading?a.picker||o.items.length>0?4:H:0);let g=0;_(()=>i.value.name,l=>{window.clearTimeout(g),f.value=l}),_([k,()=>i.value.pages],(l,r)=>{const d=l[0]!==r[0]||l[1]<(r[1]??1);o.load(i.value,a.userId,d)},{immediate:!0}),le(()=>window.clearTimeout(g));function v(l){window.clearTimeout(g),i.value=Object.assign({},i.value,{name:f.value.trim(),pages:1},l)}function w(l){f.value=l,window.clearTimeout(g),g=window.setTimeout(()=>v({}),350)}function J(l){const r=l.target.value;v(r==="directed"||r==="undirected"?{direction:r}:{direction:"all"})}function K(l){const r=l.target,d=B(r.value);r.value===""||d!==null?v({vertices:d}):r.value=String(i.value.vertices??"")}function W(){f.value="",v(z())}function Y(){i.value=Object.assign({},i.value,{pages:i.value.pages+1})}return(l,r)=>(s(),c("section",we,[m("div",Se,[x(n(ce),{label:"Поиск по названию","model-value":f.value,placeholder:"Название графа","onUpdate:modelValue":w},null,8,["model-value"]),e.picker?G("",!0):(s(),c("label",{key:0,for:n(N)},[r[4]||(r[4]=b(" Вид графа ",-1)),m("select",{id:n(N),value:i.value.direction,onChange:J},[...r[3]||(r[3]=[m("option",{value:"all"},"Все",-1),m("option",{value:"directed"},"Ориентированные",-1),m("option",{value:"undirected"},"Неориентированные",-1)])],40,Fe)],8,De)),e.picker?G("",!0):(s(),c("label",{key:1,for:n(p)},[r[5]||(r[5]=b(" Число вершин ",-1)),m("input",{id:n(p),type:"number",min:"0",max:n(Q),step:"1",value:i.value.vertices??"",onChange:K},null,40,Te)],8,$e)),!e.picker&&e.userId?(s(),C(n(ue),{key:2,label:"Только мои","model-value":i.value.mine,"onUpdate:modelValue":r[0]||(r[0]=d=>v({mine:d}))},null,8,["model-value"])):G("",!0)]),n(o).items.length||n(o).loading?(s(),c("div",{key:0,class:"library-catalog__grid","aria-busy":n(o).loading},[(s(!0),c(S,null,q(n(o).items,d=>(s(),C(Ie,{key:d.id,item:d,picker:e.picker===!0,onSelect:r[1]||(r[1]=Z=>u("select",Z))},null,8,["item","picker"]))),128)),(s(!0),c(S,null,q(I.value,d=>(s(),c("div",{key:"loading-"+d,class:"library-catalog__skeleton"},[x(n(P),{graph:null,loading:""})]))),128))],8,Be)):G("",!0),n(o).failed?(s(),c("div",_e,[r[7]||(r[7]=m("p",{role:"alert"},"Не получилось загрузить графы.",-1)),x(n(D),{onClick:r[2]||(r[2]=d=>n(o).load(i.value,e.userId,!1))},{default:L(()=>[...r[6]||(r[6]=[b("Повторить",-1)])]),_:1})])):!n(o).loading&&n(o).items.length===0?(s(),c("div",qe,[T.value?(s(),c(S,{key:0},[r[9]||(r[9]=m("p",null,"Ничего не нашлось",-1)),x(n(D),{onClick:W},{default:L(()=>[...r[8]||(r[8]=[b("Сбросить фильтры",-1)])]),_:1})],64)):(s(),c(S,{key:1},[r[11]||(r[11]=m("p",null,"В библиотеке пока нет графов.",-1)),e.canCreate&&!e.picker?(s(),C(n(D),{key:0,variant:"primary",to:{name:"graph-new"}},{default:L(()=>[...r[10]||(r[10]=[b(" Создать граф ",-1)])]),_:1})):G("",!0)],64))])):n(o).hasNext&&!n(o).loading?(s(),C(n(D),{key:3,class:"library-catalog__more",onClick:Y},{default:L(()=>[...r[12]||(r[12]=[b(" Показать ещё ",-1)])]),_:1})):G("",!0)]))}}),Ye=O(Ee,[["__scopeId","data-v-b5e4bd16"]]);export{He as C,Ke as D,Ye as G,R as M,Qe as a,Je as b,z as e,ze as f,Xe as g,We as l,Ge as r};
