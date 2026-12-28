import{A as v,W as P,S as ae,a2 as re,r as _,V as ie,a3 as ne,d as O,p as x,a1 as oe,P as se,w as N,b as w,f as n,a as p,t as y,c as d,m as $,o as s,R as le,_ as j,v as ue,i as V,n as ce,e as b,j as G,F as D,y as q,U as F,L as E,a4 as R}from"./index-Cm8QEDe-.js";import{U as de}from"./UiCheckbox-ZKu1SsFD.js";import{U as me}from"./UiTextField-o0DDXCm8.js";import{p as U}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-B-b5yILo.js";import"./getSolutionGraph-BM0Y0gbj.js";import{r as pe,G as Q}from"./GraphMiniature-Cji0a32R.js";import{f as ge}from"./backendFormat-Dr_LEAPb.js";import{l as he}from"./GraphCanvas-C1c8tMi_.js";function z(e,t){return t}const X=2147483647;function H(){return{name:"",mine:!1,direction:"all",vertices:null,pages:1}}function A(e){if(typeof e!="string"||e==="")return null;for(const a of e)if(a<"0"||a>"9")return null;const t=Number(e);return t>X?null:t}function He(e){const t=H();return typeof e.name=="string"&&(t.name=e.name.trim()),t.mine=e.mine==="1",(e.direction==="directed"||e.direction==="undirected")&&(t.direction=e.direction),t.vertices=A(e.vertices),t.pages=Math.max(1,A(e.pages)??1),t}function Je(e){const t={};return e.name!==""&&(t.name=e.name),e.mine&&(t.mine="1"),e.direction!=="all"&&(t.direction=e.direction),e.vertices!==null&&(t.vertices=String(e.vertices)),e.pages>1&&(t.pages=String(e.pages)),t}function fe(e){return e.name!==""||e.mine||e.direction!=="all"||e.vertices!==null}const M=100;function ve(e,t){const a=e*(e-1);return t?a:a/2}function Ke(e,t,a){if(!Number.isInteger(e)||e<1||e>M)return"Введите целое число вершин от 1 до "+M+".";const l=ve(e,a);return!Number.isInteger(t)||t<0||t>l?"Введите целое число рёбер от 0 до "+l+".":""}function ye(e){if(e.vertices.length<2)return e;const t=e.vertices[0];return e.vertices.every(a=>a.x===t.x&&a.y===t.y)?he(e):e}const be=v(`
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
`),Ge=v(`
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
`),J=v(`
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
`),ke=v(`
  query GetLibraryGraph($id: ID!) {
    getGraphById(id: $id) {
      ...LibraryGraphFields
    }
  }
`),We=v(`
  mutation CreateLibraryGraph($graph: GraphInput!) {
    createGraph(graph: $graph) {
      id
    }
  }
`),Ye=v(`
  mutation GenerateLibraryGraph($request: GenerateGraphRequest!) {
    generateGraph(generateGraphRequest: $request) {
      ...LibraryGraphStructure
    }
  }
`),Ze=v(`
  mutation DeleteLibraryGraph($id: ID!) {
    deleteGraph(id: $id)
  }
`);function B(e){const t=z(be,e),a=Ce(t);let l="";return t.author&&(l=[t.author.firstName,t.author.lastName].join(" ").trim()),{id:t.id,title:a.name.trim()||"Без названия",authorId:t.author?.id??null,authorName:l||"Автор неизвестен",vertexCount:t.vertexCount,edgeCount:t.edgeCount,graph:a}}function Ce(e){const t=z(Ge,e);return ye(ge(t).graph)}async function et(e){try{const a=(await P.query({query:ke,variables:{id:e},fetchPolicy:"no-cache"})).data.getGraphById;return a?B(a):null}catch(t){if(t instanceof ae&&t.graphQLErrors.some(a=>a.extensions?.classification==="NOT_FOUND"||a.extensions?.code==="NOT_FOUND"))return null;throw t}}const K=24;function W(e,t,a){return{request:{pagination:{page:a,pageSize:K},filter:{isNamed:!0,name:e.name||void 0,authorId:e.mine?t:void 0,vertexCount:e.vertices??void 0,isDirect:e.direction==="all"?void 0:e.direction==="directed"}}}}function Le(e,t){const a={items:[],pages:0,hasNext:!0};for(;a.pages<e.pages&&a.hasNext;){const l=pe(J,W(e,t,a.pages));if(l===null)break;a.items.push(...(l.getAllGraphs.items??[]).map(B)),a.hasNext=l.getAllGraphs.pagination?.hasNext===!0,a.pages=a.pages+1}return a}function xe(){const e=ie([]),t=_(!1),a=_(!1),l=_(!0);let i=0,o=0;ne(()=>{o=o+1});function g(h){e.value=h.items,l.value=h.hasNext,i=h.pages}async function k(h,I,C){o=o+1;const L=o;C&&g(Le(h,I));const f=C&&e.value.length>0;let c=C?{items:[],pages:0,hasNext:!0}:{items:e.value,pages:i,hasNext:l.value};a.value=!1,t.value=!f;try{for(;c.pages<h.pages&&c.hasNext;){const{data:T}=await P.query({query:J,variables:W(h,I,c.pages),fetchPolicy:"network-only"});if(L!==o)return;const S=T.getAllGraphs;c={items:c.items.concat((S.items??[]).map(B)),pages:c.pages+1,hasNext:S.pagination?.hasNext===!0},f||g(c)}f&&g(c)}catch{L===o&&(a.value=!0)}finally{L===o&&(t.value=!1)}}return re({items:e,loading:t,failed:a,hasNext:l,load:k})}const Ne={class:"library-card__title"},we={key:0},Ie={key:1},Se=O({__name:"LibraryGraphCard",props:{item:{},picker:{type:Boolean}},emits:["select"],setup(e,{emit:t}){const a=e,l=t,i=$(()=>a.picker?{component:"button",attributes:{type:"button"}}:{component:le,attributes:{to:{name:"graph",params:{id:a.item.id}}}});function o(){a.picker&&l("select",a.item)}return(g,k)=>(s(),x(oe(i.value.component),se({class:"library-card"},i.value.attributes,{onClick:o}),{default:N(()=>[w(n(Q),{class:"library-card__picture",graph:e.item.graph},null,8,["graph"]),p("strong",Ne,y(e.item.title),1),p("span",null,y(e.item.vertexCount)+" "+y(n(U)(e.item.vertexCount,"вершина","вершины","вершин"))+", "+y(e.item.edgeCount)+" "+y(n(U)(e.item.edgeCount,"ребро","ребра","рёбер")),1),e.item.graph.isDirected?(s(),d("span",we,"Ориентированный")):(s(),d("span",Ie,"Неориентированный")),p("span",null,y(e.item.authorName),1)]),_:1},16))}}),De=j(Se,[["__scopeId","data-v-b5374899"]]),Fe={class:"library-catalog","aria-label":"Каталог графов"},_e={class:"library-catalog__filters"},$e=["for"],Te=["id","value"],Ae=["for"],Be=["id","max","value"],Ve=["aria-busy"],qe={key:1,class:"library-catalog__status"},Ee={key:2,class:"library-catalog__status",role:"status"},Re=O({__name:"GraphLibraryCatalog",props:E({userId:{},picker:{type:Boolean},canCreate:{type:Boolean}},{modelValue:{required:!0},modelModifiers:{}}),emits:E(["select"],["update:modelValue"]),setup(e,{emit:t}){const a=e,l=t,i=ue(e,"modelValue"),o=xe(),g=_(i.value.name),k=R(),h=R(),I=$(()=>fe(i.value)),C=$(()=>{let u;return i.value.mine&&(u=a.userId),JSON.stringify([i.value.name,i.value.mine,i.value.direction,i.value.vertices,u])}),L=$(()=>o.loading?a.picker||o.items.length>0?4:K:0);let f=0;V(()=>i.value.name,u=>{window.clearTimeout(f),g.value=u}),V([C,()=>i.value.pages],(u,r)=>{const m=u[0]!==r[0]||u[1]<(r[1]??1);o.load(i.value,a.userId,m)},{immediate:!0}),ce(()=>window.clearTimeout(f));function c(u){window.clearTimeout(f),i.value=Object.assign({},i.value,{name:g.value.trim(),pages:1},u)}function T(u){g.value=u,window.clearTimeout(f),f=window.setTimeout(()=>c({}),350)}function S(u){const r=u.target.value;c(r==="directed"||r==="undirected"?{direction:r}:{direction:"all"})}function Y(u){const r=u.target,m=A(r.value);r.value===""||m!==null?c({vertices:m}):r.value=String(i.value.vertices??"")}function Z(){g.value="",c(H())}function ee(){i.value=Object.assign({},i.value,{pages:i.value.pages+1})}return(u,r)=>(s(),d("section",Fe,[p("div",_e,[w(n(me),{class:"library-catalog__search",label:"Поиск по названию","model-value":g.value,placeholder:"Название графа","onUpdate:modelValue":T},null,8,["model-value"]),e.picker?G("",!0):(s(),d("label",{key:0,for:n(h)},[r[4]||(r[4]=b(" Вид графа ",-1)),p("select",{id:n(h),value:i.value.direction,onChange:S},[...r[3]||(r[3]=[p("option",{value:"all"},"Все",-1),p("option",{value:"directed"},"Ориентированные",-1),p("option",{value:"undirected"},"Неориентированные",-1)])],40,Te)],8,$e)),e.picker?G("",!0):(s(),d("label",{key:1,for:n(k)},[r[5]||(r[5]=b(" Число вершин ",-1)),p("input",{id:n(k),type:"number",min:"0",max:n(X),step:"1",value:i.value.vertices??"",onChange:Y},null,40,Be)],8,Ae)),!e.picker&&e.userId?(s(),x(n(de),{key:2,label:"Только мои","model-value":i.value.mine,"onUpdate:modelValue":r[0]||(r[0]=m=>c({mine:m}))},null,8,["model-value"])):G("",!0)]),n(o).items.length||n(o).loading?(s(),d("div",{key:0,class:"library-catalog__grid","aria-busy":n(o).loading},[(s(!0),d(D,null,q(n(o).items,m=>(s(),x(De,{key:m.id,item:m,picker:e.picker===!0,onSelect:r[1]||(r[1]=te=>l("select",te))},null,8,["item","picker"]))),128)),(s(!0),d(D,null,q(L.value,m=>(s(),d("div",{key:"loading-"+m,class:"library-catalog__skeleton"},[w(n(Q),{graph:null,loading:""})]))),128))],8,Ve)):G("",!0),n(o).failed?(s(),d("div",qe,[r[7]||(r[7]=p("p",{role:"alert"},"Не получилось загрузить графы.",-1)),w(n(F),{onClick:r[2]||(r[2]=m=>n(o).load(i.value,e.userId,!1))},{default:N(()=>[...r[6]||(r[6]=[b("Повторить",-1)])]),_:1})])):!n(o).loading&&n(o).items.length===0?(s(),d("div",Ee,[I.value?(s(),d(D,{key:0},[r[9]||(r[9]=p("p",null,"Ничего не нашлось",-1)),w(n(F),{onClick:Z},{default:N(()=>[...r[8]||(r[8]=[b("Сбросить фильтры",-1)])]),_:1})],64)):(s(),d(D,{key:1},[r[11]||(r[11]=p("p",null,"В библиотеке пока нет графов.",-1)),e.canCreate&&!e.picker?(s(),x(n(F),{key:0,variant:"primary",to:{name:"graph-new"}},{default:N(()=>[...r[10]||(r[10]=[b(" Создать граф ",-1)])]),_:1})):G("",!0)],64))])):n(o).hasNext&&!n(o).loading?(s(),x(n(F),{key:3,class:"library-catalog__more",onClick:ee},{default:N(()=>[...r[12]||(r[12]=[b(" Показать ещё ",-1)])]),_:1})):G("",!0)]))}}),tt=j(Re,[["__scopeId","data-v-458b1482"]]);export{We as C,Ze as D,tt as G,M,He as a,Ye as b,H as e,Je as f,Ke as g,et as l,Ce as r};
