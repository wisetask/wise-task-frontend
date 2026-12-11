import{K as le,A as pe,L as ve,M as N,r as C,d as ae,o as f,c as _,F as O,y as U,D as ee,x as D,u as c,j as T,a as u,t as I,m as V,_ as ne,g as _e,i as B,B as me,n as ge,f as M,p as $,w as b,R as H,U as ye,b as E,T as j,e as he,q as ke,H as xe}from"./index-D8cyZjua.js";import{G as we}from"./GraphCanvas-DhnCOrUr.js";import"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-Cd5I39VA.js";import{T as be}from"./TaskCondition-Dul26q8m.js";import{a as Te,t as Ve,C as Ce,d as Le}from"./taskView-DXwLPGVN.js";import{P as te,p as Me}from"./getSolutionGraph-CNbo7vw6.js";import{a as Ee}from"./solutionGraph-CADGvxr0.js";import{h as Se}from"./answerHandoff-Bix4xTTk.js";import{f as Be}from"./backendFormat-CcaVyy2C.js";import"./createId-UFxoC52X.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-B-JKIr_M.js";import"./graphFile-CQySvD0u.js";import"./statistics-BjirVx3t.js";function ie(e){if(!(e instanceof le))return!1;const s=e.graphQLErrors[0];return s===void 0?!1:s.extensions?.classification==="NOT_FOUND"}function De(e){return e instanceof le&&e.networkError?"Нет связи с сервером.":ie(e)?"Такого решения нет. Возможно, его удалили.":"Не получилось загрузить решение."}function q(e){return e.label.trim()}function Q(e){const s={};for(const a of e.vertices)s[a.id]=q(a);return s}function J(e,s,a){return a||e<s?e+"→"+s:s+"→"+e}function se(e,s){const a=Q(e),r={};for(const n of e.edges)r[J(a[n.source],a[n.target],s)]=!0;return r}function Re(e,s){const a=s.isDirected,r={addedVertices:0,removedVertices:0,recoloredVertices:0,addedEdges:0,removedEdges:0},n={};for(const t of e.vertices)n[q(t)]=t;const o={},v=[];for(const t of s.vertices){const p=q(t),m=n[p];let k="same";m===void 0?(k="added",r.addedVertices=r.addedVertices+1):m.color!==t.color&&(k="recolored",r.recoloredVertices=r.recoloredVertices+1),o[p]={x:t.x,y:t.y},v.push({key:"a-"+t.id,x:t.x,y:t.y,label:t.label,color:t.color,state:k})}for(const t of e.vertices){const p=q(t);o[p]===void 0&&(o[p]={x:t.x,y:t.y},r.removedVertices=r.removedVertices+1,v.push({key:"t-"+t.id,x:t.x,y:t.y,label:t.label,color:t.color,state:"removed"}))}const i=[],x=se(e,a),L=se(s,a),w=Q(s);for(const t of s.edges){const p=w[t.source],m=w[t.target];if(o[p]===void 0||o[m]===void 0)continue;const k=x[J(p,m,a)]===!0;k||(r.addedEdges=r.addedEdges+1),i.push({key:"a-"+t.id,x1:o[p].x,y1:o[p].y,x2:o[m].x,y2:o[m].y,state:k?"same":"added"})}const y=Q(e);for(const t of e.edges){const p=y[t.source],m=y[t.target];o[p]===void 0||o[m]===void 0||L[J(p,m,a)]!==!0&&(r.removedEdges=r.removedEdges+1,i.push({key:"t-"+t.id,x1:o[p].x,y1:o[p].y,x2:o[m].x,y2:o[m].y,state:"removed"}))}return{vertices:v,edges:i,counts:r,isDirected:a}}function W(e,s,a,r){const n=e%100,o=e%10;return n>=11&&n<=14?r:o===1?s:o>=2&&o<=4?a:r}function oe(e,s){const a=[];return e>0&&a.push(e+" "+W(e,"вершина","вершины","вершин")),s>0&&a.push(s+" "+W(s,"ребро","ребра","рёбер")),a.join(" и ")}function $e(e){const s=[],a=oe(e.addedVertices,e.addedEdges);a!==""&&s.push("Добавлено: "+a);const r=oe(e.removedVertices,e.removedEdges);return r!==""&&s.push("Удалено: "+r),e.recoloredVertices>0&&s.push("Перекрашено: "+e.recoloredVertices+" "+W(e.recoloredVertices,"вершина","вершины","вершин")),s.length===0&&s.push("Граф задачи не менялся"),s}function Ie(e,s){const a=e.indexOf(s);return a===-1?null:{index:a,total:e.length,previous:a>0?e[a-1]:null,next:a<e.length-1?e[a+1]:null}}const Ae=pe(`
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
`);function Ge(){const e=N(null),s=N(null),a=N(null),r=C(!1),n=C(!1),o=N(null);let v=0;function i(){e.value=null,s.value=null,a.value=null}async function x(L){v=v+1;const w=v;n.value=!0,o.value=null,r.value=!1;try{const{data:y}=await ve.query({query:Ae,variables:{id:L},fetchPolicy:"network-only"}),t=y.getTaskSolution,p=t.task;if(t.__typename!=="SolutionGraph"||!p||p.__typename!=="TaskGraph"){w===v&&(i(),r.value=!0);return}if(w!==v)return;const m=Te(p);if(m===null){i(),r.value=!0;return}e.value=m,t.graphs.length>0?s.value=Be(t.graphs[0]).graph:s.value=null,a.value=Ve(t.isCorrect,t.pluginResults??[],m)}catch(y){w===v&&(i(),o.value=y)}finally{w===v&&(n.value=!1)}}return{view:e,answer:s,result:a,isUnsupported:r,loading:n,error:o,load:x}}const Ne={class:"diff"},He=["viewBox"],Ke=["x1","y1","x2","y2"],qe=["cx","cy","r"],Oe=["cx","cy","r"],Ue=["x","y"],Pe=ae({__name:"GraphDiffView",props:{diff:{}},setup(e){const s=e,a=V(()=>{const o={isDirected:s.diff.isDirected,vertices:[],edges:[]};for(const i of s.diff.vertices)o.vertices.push({id:i.key,label:i.label,x:i.x,y:i.y,color:i.color,weight:0});const v=Me(o);return v.x+" "+v.y+" "+v.width+" "+v.height});function r(o){return["diff__vertex--"+o.state,"diff__vertex--"+o.color.toLowerCase()]}function n(o){return{animationDelay:150+Math.min(o*40,800)+"ms"}}return(o,v)=>(f(),_("div",Ne,[(f(),_("svg",{class:"diff__svg",viewBox:a.value,role:"img","aria-label":"Чем ответ отличается от графа задачи"},[(f(!0),_(O,null,U(e.diff.edges,(i,x)=>(f(),_("line",{key:i.key,class:D(["diff__edge","diff__edge--"+i.state]),x1:i.x1,y1:i.y1,x2:i.x2,y2:i.y2,style:ee(n(x))},null,14,Ke))),128)),(f(!0),_(O,null,U(e.diff.vertices,(i,x)=>(f(),_("g",{key:i.key,class:D(["diff__vertex",r(i)]),style:ee(n(x))},[i.state!=="same"?(f(),_("circle",{key:0,class:"diff__halo",cx:i.x,cy:i.y,r:c(te)+7},null,8,qe)):T("",!0),u("circle",{class:"diff__circle",cx:i.x,cy:i.y,r:c(te)},null,8,Oe),u("text",{class:"diff__label",x:i.x,y:i.y+5,"text-anchor":"middle"},I(i.label),9,Ue)],6))),128))],8,He)),v[0]||(v[0]=u("ul",{class:"diff__legend","aria-hidden":"true"},[u("li",{class:"diff__key diff__key--added"},"добавлено"),u("li",{class:"diff__key diff__key--removed"},"удалено"),u("li",{class:"diff__key diff__key--recolored"},"перекрашено")],-1))]))}}),Fe=ne(Pe,[["__scopeId","data-v-497343e9"]]),ze={class:"solution-page"},je={key:0,class:"solution-page__message"},Qe={key:1,class:"solution-page__message solution-page__message--error",role:"alert"},Je={key:2,class:"solution-page__message"},We={key:3,class:"solution-page__body"},Xe={class:"solution-page__answer","aria-labelledby":"solution-page-answer-title"},Ye={key:"canvas",class:"solution-page__canvas"},Ze={key:"none",class:"solution-page__none"},et={key:0,class:"solution-page__nav","aria-label":"Попытки по этой задаче"},tt=["disabled"],st={class:"solution-page__nav-middle"},ot={class:"solution-page__nav-text"},lt={class:"solution-page__nav-dots"},at=["disabled"],nt={class:"solution-page__tools"},it=["aria-pressed"],rt={key:0,class:"solution-page__diff-text"},K=12,ut=1300,dt=ae({__name:"SolutionPage",setup(e){const s=ke(),a=he(),r=_e(),{view:n,answer:o,result:v,isUnsupported:i,loading:x,error:L,load:w}=Ge(),y=C(null),t=C(!1),p=C([]),m=C({}),k=C(0),A=C("");let X="",P=0;const R=V(()=>String(s.params.id)),F=V(()=>r.user===null?"":r.user.id),h=V(()=>Ie(p.value,R.value)),re=V(()=>n.value===null?{}:Le(n.value,v.value)),S=V(()=>n.value===null||n.value.graph===null||o.value===null?null:Re(n.value.graph,o.value)),ue=V(()=>S.value===null?[]:$e(S.value.counts)),de=V(()=>{const d=p.value;if(h.value===null||d.length<=K)return d;let l=h.value.index-Math.floor(K/2);return l=Math.max(0,Math.min(l,d.length-K)),d.slice(l,l+K)});B(R,d=>w(d),{immediate:!0}),B(o,(d,l)=>{l!==null&&d!==null&&y.value!==null&&y.value.expectJump(l)},{flush:"pre"}),B(o,(d,l)=>{l!==null&&d!==null&&xe(()=>{y.value!==null&&y.value.fitView()})}),B(v,d=>{d!==null&&(k.value=k.value+1,window.clearTimeout(P),A.value=d.isCorrect?"ok":"fail",P=window.setTimeout(()=>{A.value=""},ut))}),B(n,Y),B(F,Y);async function Y(){if(n.value===null||F.value===""||n.value.id===X&&p.value.includes(R.value))return;X=n.value.id;const d=await Ee(n.value.id,F.value);if(d===null)return;const l=[],g={};for(const z of d)l.push(z.id),g[z.id]=z.isCorrect;p.value=l,m.value=g}function G(d){d!==null&&a.push({name:"solution",params:{id:d}})}function ce(){n.value===null||o.value===null||(Se(n.value.id,o.value),a.push({name:"task",params:{id:n.value.id}}))}function fe(d){return d instanceof HTMLInputElement||d instanceof HTMLTextAreaElement}function Z(d){h.value===null||fe(d.target)||d.ctrlKey||d.metaKey||(d.key==="ArrowLeft"?G(h.value.previous):d.key==="ArrowRight"&&G(h.value.next))}return me(()=>{window.addEventListener("keydown",Z)}),ge(()=>{window.removeEventListener("keydown",Z),window.clearTimeout(P)}),(d,l)=>(f(),_("main",ze,[c(n)===null&&c(x)?(f(),_("p",je,[...l[4]||(l[4]=[u("span",{class:"solution-page__loader","aria-hidden":"true"},[u("span"),u("span"),u("span")],-1),M(" Загружаю решение… ",-1)])])):c(L)!==null?(f(),_("div",Qe,[u("span",null,I(c(De)(c(L))),1),c(ie)(c(L))?(f(),$(c(H),{key:0,to:{name:"solutions"}},{default:b(()=>[...l[5]||(l[5]=[M(" К моим решениям ",-1)])]),_:1})):(f(),$(c(ye),{key:1,size:"sm",onClick:l[0]||(l[0]=g=>c(w)(R.value))},{default:b(()=>[...l[6]||(l[6]=[M("Повторить",-1)])]),_:1}))])):c(i)?(f(),_("p",Je," Это решение задачи на написание кода или задачи, которой больше нет. Такие решения новый сайт пока не открывает. ")):c(n)!==null?(f(),_("div",We,[E(c(be),{view:c(n),hints:[],marks:re.value},{top:b(()=>[E(c(H),{class:"solution-page__back",to:{name:"solutions"}},{default:b(()=>[...l[7]||(l[7]=[u("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[u("path",{d:"M15 6 L9 12 L15 18"})],-1),M(" Мои решения ",-1)])]),_:1})]),_:1},8,["view","marks"]),u("section",Xe,[l[13]||(l[13]=u("h2",{id:"solution-page-answer-title",class:"solution-page__hidden-title"},"Ваше решение",-1)),u("div",{class:D(["solution-page__stage",{"solution-page__stage--busy":c(x)}])},[E(j,{name:"solution-swap",mode:"out-in"},{default:b(()=>[t.value&&S.value!==null?(f(),$(Fe,{key:"diff",diff:S.value},null,8,["diff"])):c(o)!==null?(f(),_("div",Ye,[E(c(we),{ref_key:"canvas",ref:y,graph:c(o),readonly:""},null,8,["graph"])])):(f(),_("p",Ze,"Решение не нашлось на сервере."))]),_:1}),h.value!==null?(f(),_("nav",et,[u("button",{type:"button",class:"solution-page__arrow",disabled:h.value.previous===null,title:"Предыдущая попытка (←)","aria-label":"Предыдущая попытка",onClick:l[1]||(l[1]=g=>G(h.value.previous))},[...l[8]||(l[8]=[u("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[u("path",{d:"M15 6 L9 12 L15 18"})],-1)])],8,tt),u("div",st,[u("span",ot," Попытка "+I(h.value.index+1)+" из "+I(h.value.total),1),u("span",lt,[(f(!0),_(O,null,U(de.value,g=>(f(),$(c(H),{key:g,class:D(["solution-page__nav-dot",{"solution-page__nav-dot--ok":m.value[g]===!0,"solution-page__nav-dot--current":g===R.value}]),to:{name:"solution",params:{id:g}},"aria-label":"Попытка "+(p.value.indexOf(g)+1)},null,8,["class","to","aria-label"]))),128))])]),u("button",{type:"button",class:"solution-page__arrow",disabled:h.value.next===null,title:"Следующая попытка (→)","aria-label":"Следующая попытка",onClick:l[2]||(l[2]=g=>G(h.value.next))},[...l[9]||(l[9]=[u("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[u("path",{d:"M9 6 L15 12 L9 18"})],-1)])],8,at)])):T("",!0),u("div",nt,[S.value!==null?(f(),_("button",{key:0,type:"button",class:D(["solution-page__tool",{"solution-page__tool--on":t.value}]),"aria-pressed":t.value,onClick:l[3]||(l[3]=g=>t.value=!t.value)},[...l[10]||(l[10]=[u("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[u("path",{d:"M7 4 V20 M17 4 V20 M4 8 H10 M14 16 H20"})],-1),M(" Что я изменил ",-1)])],10,it)):T("",!0),c(o)!==null?(f(),_("button",{key:1,type:"button",class:"solution-page__tool",onClick:ce},[...l[11]||(l[11]=[u("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[u("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1),M(" Продолжить с этого решения ",-1)])])):T("",!0),E(c(H),{class:"solution-page__tool solution-page__tool--main",to:{name:"task",params:{id:c(n).id}}},{default:b(()=>[...l[12]||(l[12]=[M(" Решить заново ",-1)])]),_:1},8,["to"])]),E(j,{name:"solution-card"},{default:b(()=>[t.value&&S.value!==null?(f(),_("ul",rt,[(f(!0),_(O,null,U(ue.value,g=>(f(),_("li",{key:g},I(g),1))),128))])):T("",!0)]),_:1}),E(j,{name:"solution-card",mode:"out-in"},{default:b(()=>[c(v)!==null?(f(),$(c(Ce),{key:k.value,class:"solution-page__result",result:c(v),"success-title":"Решение верное","failure-title":"Решение неверное"},null,8,["result"])):T("",!0)]),_:1}),A.value!==""?(f(),_("div",{key:"flash-"+k.value,class:D(["solution-page__flash","solution-page__flash--"+A.value]),"aria-hidden":"true"},null,2)):T("",!0)],2)])])):T("",!0)]))}}),Vt=ne(dt,[["__scopeId","data-v-29c436fb"]]);export{Vt as default};
