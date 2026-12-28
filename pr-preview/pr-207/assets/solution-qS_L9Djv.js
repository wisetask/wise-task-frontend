import{S as ve,A as xe,W as we,V as G,r as w,d as F,c as m,F as q,y as K,D as le,x as C,f as u,j as T,a as d,t as D,m as b,o as c,_ as P,p as B,R as me,v as be,e as M,b as S,w as V,L as ie,g as Te,i as $,B as Ce,n as Se,U as re,I as ue,O as ce,T as Y,q as Ve,u as Le,H as Be}from"./index-Cm8QEDe-.js";import{u as Me}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-B-b5yILo.js";import{U as Ee}from"./UiBackLink-BDCsVRmo.js";import{U as $e}from"./UiSegmented-Bnz6RxIP.js";import{G as De}from"./GraphCanvas-C1c8tMi_.js";import{T as Ie,a as Ae,n as Ne}from"./taskTabs-BO0V_aC_.js";import{a as Re,t as Ue,C as Ge,d as Oe}from"./taskView-B9Nglalz.js";import{P as de,p as He}from"./getSolutionGraph-BM0Y0gbj.js";import{a as qe}from"./solutionGraph-CgE0w8fv.js";import{h as Ke}from"./answerHandoff-I2rb7pWJ.js";import{f as Fe}from"./backendFormat-Dr_LEAPb.js";import"./createId-UFxoC52X.js";import"./UiTooltip-DBeE5Rnt.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-9NNY-So_.js";import"./graphFile-D4mxyAOO.js";function _e(e){if(!(e instanceof ve))return!1;const o=e.graphQLErrors[0];return o===void 0?!1:o.extensions?.classification==="NOT_FOUND"}function Pe(e){return e instanceof ve&&e.networkError?"Нет связи с сервером.":_e(e)?"Такого решения нет. Возможно, его удалили.":"Не получилось загрузить решение."}function H(e){return e.label.trim()}function Z(e){const o={};for(const s of e.vertices)o[s.id]=H(s);return o}function ee(e,o,s){return s||e<o?e+"→"+o:o+"→"+e}function fe(e,o){const s=Z(e),l={};for(const r of e.edges)l[ee(s[r.source],s[r.target],o)]=!0;return l}function ze(e,o){const s=o.isDirected,l={addedVertices:0,removedVertices:0,recoloredVertices:0,addedEdges:0,removedEdges:0},r={};for(const n of e.vertices)r[H(n)]=n;const t={},i=[];for(const n of o.vertices){const f=H(n),_=r[f];let y="same";_===void 0?(y="added",l.addedVertices=l.addedVertices+1):_.color!==n.color&&(y="recolored",l.recoloredVertices=l.recoloredVertices+1),t[f]={x:n.x,y:n.y},i.push({key:"a-"+n.id,x:n.x,y:n.y,label:n.label,color:n.color,state:y})}for(const n of e.vertices){const f=H(n);t[f]===void 0&&(t[f]={x:n.x,y:n.y},l.removedVertices=l.removedVertices+1,i.push({key:"t-"+n.id,x:n.x,y:n.y,label:n.label,color:n.color,state:"removed"}))}const a=[],k=fe(e,s),L=fe(o,s),h=Z(o);for(const n of o.edges){const f=h[n.source],_=h[n.target];if(t[f]===void 0||t[_]===void 0)continue;const y=k[ee(f,_,s)]===!0;y||(l.addedEdges=l.addedEdges+1),a.push({key:"a-"+n.id,x1:t[f].x,y1:t[f].y,x2:t[_].x,y2:t[_].y,state:y?"same":"added"})}const g=Z(e);for(const n of e.edges){const f=g[n.source],_=g[n.target];t[f]===void 0||t[_]===void 0||L[ee(f,_,s)]!==!0&&(l.removedEdges=l.removedEdges+1,a.push({key:"t-"+n.id,x1:t[f].x,y1:t[f].y,x2:t[_].x,y2:t[_].y,state:"removed"}))}return{vertices:i,edges:a,counts:l,isDirected:s}}function te(e,o,s,l){const r=e%100,t=e%10;return r>=11&&r<=14?l:t===1?o:t>=2&&t<=4?s:l}function pe(e,o){const s=[];return e>0&&s.push(e+" "+te(e,"вершина","вершины","вершин")),o>0&&s.push(o+" "+te(o,"ребро","ребра","рёбер")),s.join(" и ")}function We(e){const o=[],s=pe(e.addedVertices,e.addedEdges);s!==""&&o.push("Добавлено: "+s);const l=pe(e.removedVertices,e.removedEdges);return l!==""&&o.push("Удалено: "+l),e.recoloredVertices>0&&o.push("Перекрашено: "+e.recoloredVertices+" "+te(e.recoloredVertices,"вершина","вершины","вершин")),o.length===0&&o.push("Граф задачи не менялся"),o}function je(e,o){const s=e.indexOf(o);return s===-1?null:{index:s,total:e.length,previous:s>0?e[s-1]:null,next:s<e.length-1?e[s+1]:null}}const Qe=xe(`
  query GetSolution($id: ID!) {
    getTaskSolution(id: $id) {
      __typename
      id
      isCorrect
      task {
        __typename
        id
        name
        description
        category
        author {
          firstName
          lastName
        }
        ... on TaskGraph {
          isHiddenMistake
          rule {
            isColor
            isEdit
            isMove
            isDelete
          }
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
          conditions {
            plugin {
              id
              name
            }
            value
            mistakeText
            sign
            pluginType
          }
        }
      }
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
        pluginResults {
          plugin {
            id
            name
          }
          isCorrect
          value
          trueValue
          pluginMessage
        }
      }
    }
  }
`);function Je(){const e=G(null),o=G(null),s=G(null),l=w(!1),r=w(!1),t=G(null);let i=0;function a(){e.value=null,o.value=null,s.value=null}async function k(L){i=i+1;const h=i;r.value=!0,t.value=null,l.value=!1;try{const{data:g}=await we.query({query:Qe,variables:{id:L},fetchPolicy:"network-only"}),n=g.getTaskSolution,f=n.task;if(n.__typename!=="SolutionGraph"||!f||f.__typename!=="TaskGraph"){h===i&&(a(),l.value=!0);return}if(h!==i)return;const _=Re(f);if(_===null){a(),l.value=!0;return}e.value=_,n.graphs.length>0?o.value=Fe(n.graphs[0]).graph:o.value=null,s.value=Ue(n.isCorrect,n.pluginResults??[],_)}catch(g){h===i&&(a(),t.value=g)}finally{h===i&&(r.value=!1)}}return{view:e,answer:o,result:s,isUnsupported:l,loading:r,error:t,load:k}}const Xe={class:"diff"},Ye=["viewBox"],Ze=["x1","y1","x2","y2"],et=["cx","cy","r"],tt=["cx","cy","r"],ot=["x","y"],st=F({__name:"GraphDiffView",props:{diff:{}},setup(e){const o=e,s=b(()=>{const t={isDirected:o.diff.isDirected,vertices:[],edges:[]};for(const a of o.diff.vertices)t.vertices.push({id:a.key,label:a.label,x:a.x,y:a.y,color:a.color,weight:0});const i=He(t);return i.x+" "+i.y+" "+i.width+" "+i.height});function l(t){return["diff__vertex--"+t.state,"diff__vertex--"+t.color.toLowerCase()]}function r(t){return{animationDelay:150+Math.min(t*40,800)+"ms"}}return(t,i)=>(c(),m("div",Xe,[(c(),m("svg",{class:"diff__svg",viewBox:s.value,role:"img","aria-label":"Чем ответ отличается от графа задачи"},[(c(!0),m(q,null,K(e.diff.edges,(a,k)=>(c(),m("line",{key:a.key,class:C(["diff__edge","diff__edge--"+a.state]),x1:a.x1,y1:a.y1,x2:a.x2,y2:a.y2,style:le(r(k))},null,14,Ze))),128)),(c(!0),m(q,null,K(e.diff.vertices,(a,k)=>(c(),m("g",{key:a.key,class:C(["diff__vertex",l(a)]),style:le(r(k))},[a.state!=="same"?(c(),m("circle",{key:0,class:"diff__halo",cx:a.x,cy:a.y,r:u(de)+7},null,8,et)):T("",!0),d("circle",{class:"diff__circle",cx:a.x,cy:a.y,r:u(de)},null,8,tt),d("text",{class:"diff__label",x:a.x,y:a.y+5,"text-anchor":"middle"},D(a.label),9,ot)],6))),128))],8,Ye)),i[0]||(i[0]=d("ul",{class:"diff__legend","aria-hidden":"true"},[d("li",{class:"diff__key diff__key--added"},"добавлено"),d("li",{class:"diff__key diff__key--removed"},"удалено"),d("li",{class:"diff__key diff__key--recolored"},"перекрашено")],-1))]))}}),at=P(st,[["__scopeId","data-v-8068774d"]]),nt=["disabled"],lt={class:"solution-page__nav-middle"},it={class:"solution-page__nav-text"},rt={class:"solution-page__nav-dots"},ut=["disabled"],O=12,ct=F({__name:"SolutionNav",props:{ids:{},solved:{},currentId:{},place:{},compact:{type:Boolean}},emits:["go"],setup(e,{emit:o}){const s=e,l=o,r=b(()=>{if(s.ids.length<=O)return s.ids;const t=s.place.index-Math.floor(O/2),i=Math.max(0,Math.min(t,s.ids.length-O));return s.ids.slice(i,i+O)});return(t,i)=>(c(),m("nav",{class:C(["solution-page__nav",{"solution-page__nav--compact":e.compact}]),"aria-label":"Попытки по этой задаче"},[d("button",{type:"button",class:"solution-page__arrow",disabled:e.place.previous===null,title:"Предыдущая попытка (←)","aria-label":"Предыдущая попытка",onClick:i[0]||(i[0]=a=>l("go",e.place.previous))},[...i[2]||(i[2]=[d("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[d("path",{d:"M15 6 L9 12 L15 18"})],-1)])],8,nt),d("div",lt,[d("span",it," Попытка "+D(e.place.index+1)+" из "+D(e.place.total),1),d("span",rt,[(c(!0),m(q,null,K(r.value,a=>(c(),B(u(me),{key:a,class:C(["solution-page__nav-dot",{"solution-page__nav-dot--ok":e.solved[a]===!0,"solution-page__nav-dot--current":a===e.currentId}]),to:{name:"solution",params:{id:a}},"aria-label":"Попытка "+(e.ids.indexOf(a)+1)},null,8,["class","to","aria-label"]))),128))])]),d("button",{type:"button",class:"solution-page__arrow",disabled:e.place.next===null,title:"Следующая попытка (→)","aria-label":"Следующая попытка",onClick:i[1]||(i[1]=a=>l("go",e.place.next))},[...i[3]||(i[3]=[d("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[d("path",{d:"M9 6 L15 12 L9 18"})],-1)])],8,ut)],2))}}),dt=P(ct,[["__scopeId","data-v-d7fdbadb"]]),ft=["aria-pressed"],pt=F({__name:"SolutionTools",props:ie({taskId:{},canCompare:{type:Boolean},canContinue:{type:Boolean},compact:{type:Boolean}},{comparing:{type:Boolean,required:!0},comparingModifiers:{}}),emits:ie(["continue"],["update:comparing"]),setup(e,{emit:o}){const s=o,l=be(e,"comparing");return(r,t)=>(c(),m("div",{class:C(["solution-page__tools",{"solution-page__tools--compact":e.compact}])},[e.canCompare?(c(),m("button",{key:0,type:"button",class:C(["solution-page__tool",{"solution-page__tool--on":l.value}]),"aria-pressed":l.value,onClick:t[0]||(t[0]=i=>l.value=!l.value)},[...t[2]||(t[2]=[d("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[d("path",{d:"M7 4 V20 M17 4 V20 M4 8 H10 M14 16 H20"})],-1),M(" Что я изменил ",-1)])],10,ft)):T("",!0),e.canContinue?(c(),m("button",{key:1,type:"button",class:"solution-page__tool","aria-label":"Продолжить с этого решения",onClick:t[1]||(t[1]=i=>s("continue"))},[t[3]||(t[3]=d("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[d("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1)),M(" "+D(e.compact?"Продолжить":"Продолжить с этого решения"),1)])):T("",!0),S(u(me),{class:"solution-page__tool solution-page__tool--main",to:{name:"task",params:{id:e.taskId}}},{default:V(()=>[...t[4]||(t[4]=[M(" Решить заново ",-1)])]),_:1},8,["to"])],2))}}),vt=P(pt,[["__scopeId","data-v-e6c4951f"]]),mt={key:0,class:"solution-page__message"},_t={key:1,class:"solution-page__message solution-page__message--error",role:"alert"},gt={key:2,class:"solution-page__message"},yt={class:"solution-page__answer","aria-labelledby":"solution-page-answer-title"},kt={key:"canvas",class:"solution-page__view solution-page__canvas"},ht={key:"none",class:"solution-page__view solution-page__none"},xt={key:0,class:"solution-page__diff-text"},wt=1300,bt=1100,Tt=F({__name:"SolutionPage",setup(e){const o=Ve(),s=Le(),l=Te(),{view:r,answer:t,result:i,isUnsupported:a,loading:k,error:L,load:h}=Je(),g=w(null),n=w(!1),f=w([]),_=w({}),y=w(0),R=w("");let oe="",z=0;const se=w(null),{width:W}=Me(se),I=b(()=>Ne(W.value)),j=b(()=>W.value>0&&W.value<bt),U=w("answer"),A=b(()=>String(o.params.id)),Q=b(()=>l.user===null?"":l.user.id),N=b(()=>je(f.value,A.value)),ge=b(()=>r.value===null?{}:Oe(r.value,i.value)),E=b(()=>r.value===null||r.value.graph===null||t.value===null?null:ze(r.value.graph,t.value)),ye=b(()=>E.value===null?[]:We(E.value.counts));$(A,p=>h(p),{immediate:!0}),$(t,(p,v)=>{v!==null&&p!==null&&g.value!==null&&g.value.expectJump(v)},{flush:"pre"}),$(t,(p,v)=>{v!==null&&p!==null&&Be(()=>{g.value!==null&&g.value.fitView()})}),$(i,p=>{p!==null&&(y.value=y.value+1,window.clearTimeout(z),R.value=p.isCorrect?"ok":"fail",z=window.setTimeout(()=>{R.value=""},wt))}),$(r,ae),$(Q,ae);async function ae(){if(r.value===null||Q.value===""||r.value.id===oe&&f.value.includes(A.value))return;oe=r.value.id;const p=await qe(r.value.id,Q.value);if(p===null)return;const v=[],x={};for(const X of p)v.push(X.id),x[X.id]=X.isCorrect;f.value=v,_.value=x}function J(p){p!==null&&s.push({name:"solution",params:{id:p}})}function ke(){r.value===null||t.value===null||(Ke(r.value.id,t.value),s.push({name:"task",params:{id:r.value.id}}))}function he(p){return p instanceof HTMLInputElement||p instanceof HTMLTextAreaElement}function ne(p){N.value===null||he(p.target)||p.ctrlKey||p.metaKey||(p.key==="ArrowLeft"?J(N.value.previous):p.key==="ArrowRight"&&J(N.value.next))}return Ce(()=>{window.addEventListener("keydown",ne)}),Se(()=>{window.removeEventListener("keydown",ne),window.clearTimeout(z)}),(p,v)=>(c(),m("main",{ref_key:"root",ref:se,class:"solution-page"},[u(r)===null&&u(k)?(c(),m("p",mt,[...v[3]||(v[3]=[d("span",{class:"solution-page__loader","aria-hidden":"true"},[d("span"),d("span"),d("span")],-1),M(" Загружаю решение… ",-1)])])):u(L)!==null?(c(),m("div",_t,[d("span",null,D(u(Pe)(u(L))),1),u(_e)(u(L))?(c(),B(u(re),{key:0,size:"sm",to:{name:"solutions"}},{default:V(()=>[...v[4]||(v[4]=[M(" К моим решениям ",-1)])]),_:1})):(c(),B(u(re),{key:1,size:"sm",onClick:v[0]||(v[0]=x=>u(h)(A.value))},{default:V(()=>[...v[5]||(v[5]=[M("Повторить",-1)])]),_:1}))])):u(a)?(c(),m("p",gt," Это решение задачи на написание кода или задачи, которой больше нет. Такие решения новый сайт пока не открывает. ")):u(r)!==null?(c(),m("div",{key:3,class:C(["solution-page__body",{"solution-page__body--tabs":I.value}])},[I.value?(c(),B(u($e),{key:0,modelValue:U.value,"onUpdate:modelValue":v[1]||(v[1]=x=>U.value=x),class:"solution-page__tabs",options:u(Ie),label:"Часть страницы"},null,8,["modelValue","options"])):T("",!0),ue(S(u(Ae),{view:u(r),hints:[],marks:ge.value,pinned:I.value},{top:V(()=>[S(u(Ee),{to:{name:"solutions"}},{default:V(()=>[...v[6]||(v[6]=[M("Мои решения",-1)])]),_:1})]),_:1},8,["view","marks","pinned"]),[[ce,!I.value||U.value==="condition"]]),ue(d("section",yt,[v[7]||(v[7]=d("h2",{id:"solution-page-answer-title",class:"solution-page__hidden-title"},"Ваше решение",-1)),d("div",{class:C(["solution-page__stage",{"solution-page__stage--busy":u(k),"solution-page__stage--compact":j.value}])},[S(Y,{name:"solution-swap",mode:"out-in"},{default:V(()=>[n.value&&E.value!==null?(c(),B(at,{key:"diff",class:"solution-page__view",diff:E.value},null,8,["diff"])):u(t)!==null?(c(),m("div",kt,[S(u(De),{ref_key:"canvas",ref:g,graph:u(t),readonly:""},null,8,["graph"])])):(c(),m("p",ht," Решение не нашлось на сервере. "))]),_:1}),N.value!==null?(c(),B(dt,{key:0,ids:f.value,solved:_.value,"current-id":A.value,place:N.value,compact:j.value,onGo:J},null,8,["ids","solved","current-id","place","compact"])):T("",!0),S(vt,{comparing:n.value,"onUpdate:comparing":v[2]||(v[2]=x=>n.value=x),"task-id":u(r).id,"can-compare":E.value!==null,"can-continue":u(t)!==null,compact:j.value,onContinue:ke},null,8,["comparing","task-id","can-compare","can-continue","compact"]),S(Y,{name:"solution-card"},{default:V(()=>[n.value&&E.value!==null?(c(),m("ul",xt,[(c(!0),m(q,null,K(ye.value,x=>(c(),m("li",{key:x},D(x),1))),128))])):T("",!0)]),_:1}),S(Y,{name:"solution-card",mode:"out-in"},{default:V(()=>[u(i)!==null?(c(),B(u(Ge),{key:y.value,class:"solution-page__result",result:u(i),"success-title":"Решение верное","failure-title":"Решение неверное"},null,8,["result"])):T("",!0)]),_:1}),R.value!==""?(c(),m("div",{key:"flash-"+y.value,class:C(["solution-page__flash","solution-page__flash--"+R.value]),"aria-hidden":"true"},null,2)):T("",!0)],2)],512),[[ce,!I.value||U.value==="answer"]])],2)):T("",!0)],512))}}),Ht=P(Tt,[["__scopeId","data-v-c61461fc"]]);export{Ht as default};
