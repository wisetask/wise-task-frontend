import{P as ae,A as ve,S as _e,Q as N,r as C,d as ne,c as _,F as q,y as K,D as Z,x as D,f as d,j as T,a as c,t as I,m as V,o as f,_ as ie,g as me,i as B,B as ge,n as ye,e as E,p as $,w as b,U as ee,b as M,T as z,R as te,u as he,q as ke,H as xe}from"./index-CKCL2NcZ.js";import{U as we}from"./UiBackLink-BtCnwQd4.js";import{G as be}from"./GraphCanvas-CA4bVR-n.js";import"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-pb_CRbks.js";import{T as Te}from"./TaskCondition-fY-LM6s4.js";import{a as Ve,t as Ce,C as Le,d as Ee}from"./taskView-4FDCcLaJ.js";import{P as se,p as Me}from"./getSolutionGraph-CtLUPsLw.js";import{a as Se}from"./solutionGraph-p_2LQgxS.js";import{h as Be}from"./answerHandoff-CDx8Zxcl.js";import{f as De}from"./backendFormat-DULjEsnQ.js";import"./createId-UFxoC52X.js";import"./UiTooltip-CEFTegcU.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-DlVVxTgV.js";import"./graphFile-BOaXq0or.js";function re(e){if(!(e instanceof ae))return!1;const s=e.graphQLErrors[0];return s===void 0?!1:s.extensions?.classification==="NOT_FOUND"}function Re(e){return e instanceof ae&&e.networkError?"Нет связи с сервером.":re(e)?"Такого решения нет. Возможно, его удалили.":"Не получилось загрузить решение."}function H(e){return e.label.trim()}function Q(e){const s={};for(const a of e.vertices)s[a.id]=H(a);return s}function j(e,s,a){return a||e<s?e+"→"+s:s+"→"+e}function oe(e,s){const a=Q(e),r={};for(const n of e.edges)r[j(a[n.source],a[n.target],s)]=!0;return r}function $e(e,s){const a=s.isDirected,r={addedVertices:0,removedVertices:0,recoloredVertices:0,addedEdges:0,removedEdges:0},n={};for(const t of e.vertices)n[H(t)]=t;const o={},v=[];for(const t of s.vertices){const p=H(t),m=n[p];let k="same";m===void 0?(k="added",r.addedVertices=r.addedVertices+1):m.color!==t.color&&(k="recolored",r.recoloredVertices=r.recoloredVertices+1),o[p]={x:t.x,y:t.y},v.push({key:"a-"+t.id,x:t.x,y:t.y,label:t.label,color:t.color,state:k})}for(const t of e.vertices){const p=H(t);o[p]===void 0&&(o[p]={x:t.x,y:t.y},r.removedVertices=r.removedVertices+1,v.push({key:"t-"+t.id,x:t.x,y:t.y,label:t.label,color:t.color,state:"removed"}))}const i=[],x=oe(e,a),L=oe(s,a),w=Q(s);for(const t of s.edges){const p=w[t.source],m=w[t.target];if(o[p]===void 0||o[m]===void 0)continue;const k=x[j(p,m,a)]===!0;k||(r.addedEdges=r.addedEdges+1),i.push({key:"a-"+t.id,x1:o[p].x,y1:o[p].y,x2:o[m].x,y2:o[m].y,state:k?"same":"added"})}const y=Q(e);for(const t of e.edges){const p=y[t.source],m=y[t.target];o[p]===void 0||o[m]===void 0||L[j(p,m,a)]!==!0&&(r.removedEdges=r.removedEdges+1,i.push({key:"t-"+t.id,x1:o[p].x,y1:o[p].y,x2:o[m].x,y2:o[m].y,state:"removed"}))}return{vertices:v,edges:i,counts:r,isDirected:a}}function J(e,s,a,r){const n=e%100,o=e%10;return n>=11&&n<=14?r:o===1?s:o>=2&&o<=4?a:r}function le(e,s){const a=[];return e>0&&a.push(e+" "+J(e,"вершина","вершины","вершин")),s>0&&a.push(s+" "+J(s,"ребро","ребра","рёбер")),a.join(" и ")}function Ie(e){const s=[],a=le(e.addedVertices,e.addedEdges);a!==""&&s.push("Добавлено: "+a);const r=le(e.removedVertices,e.removedEdges);return r!==""&&s.push("Удалено: "+r),e.recoloredVertices>0&&s.push("Перекрашено: "+e.recoloredVertices+" "+J(e.recoloredVertices,"вершина","вершины","вершин")),s.length===0&&s.push("Граф задачи не менялся"),s}function Ae(e,s){const a=e.indexOf(s);return a===-1?null:{index:a,total:e.length,previous:a>0?e[a-1]:null,next:a<e.length-1?e[a+1]:null}}const Ge=ve(`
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
`);function Ne(){const e=N(null),s=N(null),a=N(null),r=C(!1),n=C(!1),o=N(null);let v=0;function i(){e.value=null,s.value=null,a.value=null}async function x(L){v=v+1;const w=v;n.value=!0,o.value=null,r.value=!1;try{const{data:y}=await _e.query({query:Ge,variables:{id:L},fetchPolicy:"network-only"}),t=y.getTaskSolution,p=t.task;if(t.__typename!=="SolutionGraph"||!p||p.__typename!=="TaskGraph"){w===v&&(i(),r.value=!0);return}if(w!==v)return;const m=Ve(p);if(m===null){i(),r.value=!0;return}e.value=m,t.graphs.length>0?s.value=De(t.graphs[0]).graph:s.value=null,a.value=Ce(t.isCorrect,t.pluginResults??[],m)}catch(y){w===v&&(i(),o.value=y)}finally{w===v&&(n.value=!1)}}return{view:e,answer:s,result:a,isUnsupported:r,loading:n,error:o,load:x}}const Ue={class:"diff"},He=["viewBox"],qe=["x1","y1","x2","y2"],Ke=["cx","cy","r"],Oe=["cx","cy","r"],Pe=["x","y"],Fe=ne({__name:"GraphDiffView",props:{diff:{}},setup(e){const s=e,a=V(()=>{const o={isDirected:s.diff.isDirected,vertices:[],edges:[]};for(const i of s.diff.vertices)o.vertices.push({id:i.key,label:i.label,x:i.x,y:i.y,color:i.color,weight:0});const v=Me(o);return v.x+" "+v.y+" "+v.width+" "+v.height});function r(o){return["diff__vertex--"+o.state,"diff__vertex--"+o.color.toLowerCase()]}function n(o){return{animationDelay:150+Math.min(o*40,800)+"ms"}}return(o,v)=>(f(),_("div",Ue,[(f(),_("svg",{class:"diff__svg",viewBox:a.value,role:"img","aria-label":"Чем ответ отличается от графа задачи"},[(f(!0),_(q,null,K(e.diff.edges,(i,x)=>(f(),_("line",{key:i.key,class:D(["diff__edge","diff__edge--"+i.state]),x1:i.x1,y1:i.y1,x2:i.x2,y2:i.y2,style:Z(n(x))},null,14,qe))),128)),(f(!0),_(q,null,K(e.diff.vertices,(i,x)=>(f(),_("g",{key:i.key,class:D(["diff__vertex",r(i)]),style:Z(n(x))},[i.state!=="same"?(f(),_("circle",{key:0,class:"diff__halo",cx:i.x,cy:i.y,r:d(se)+7},null,8,Ke)):T("",!0),c("circle",{class:"diff__circle",cx:i.x,cy:i.y,r:d(se)},null,8,Oe),c("text",{class:"diff__label",x:i.x,y:i.y+5,"text-anchor":"middle"},I(i.label),9,Pe)],6))),128))],8,He)),v[0]||(v[0]=c("ul",{class:"diff__legend","aria-hidden":"true"},[c("li",{class:"diff__key diff__key--added"},"добавлено"),c("li",{class:"diff__key diff__key--removed"},"удалено"),c("li",{class:"diff__key diff__key--recolored"},"перекрашено")],-1))]))}}),ze=ie(Fe,[["__scopeId","data-v-497343e9"]]),Qe={class:"solution-page"},je={key:0,class:"solution-page__message"},Je={key:1,class:"solution-page__message solution-page__message--error",role:"alert"},We={key:2,class:"solution-page__message"},Xe={key:3,class:"solution-page__body"},Ye={class:"solution-page__answer","aria-labelledby":"solution-page-answer-title"},Ze={key:"canvas",class:"solution-page__canvas"},et={key:"none",class:"solution-page__none"},tt={key:0,class:"solution-page__nav","aria-label":"Попытки по этой задаче"},st=["disabled"],ot={class:"solution-page__nav-middle"},lt={class:"solution-page__nav-text"},at={class:"solution-page__nav-dots"},nt=["disabled"],it={class:"solution-page__tools"},rt=["aria-pressed"],ut={key:0,class:"solution-page__diff-text"},U=12,dt=1300,ct=ne({__name:"SolutionPage",setup(e){const s=ke(),a=he(),r=me(),{view:n,answer:o,result:v,isUnsupported:i,loading:x,error:L,load:w}=Ne(),y=C(null),t=C(!1),p=C([]),m=C({}),k=C(0),A=C("");let W="",O=0;const R=V(()=>String(s.params.id)),P=V(()=>r.user===null?"":r.user.id),h=V(()=>Ae(p.value,R.value)),ue=V(()=>n.value===null?{}:Ee(n.value,v.value)),S=V(()=>n.value===null||n.value.graph===null||o.value===null?null:$e(n.value.graph,o.value)),de=V(()=>S.value===null?[]:Ie(S.value.counts)),ce=V(()=>{const u=p.value;if(h.value===null||u.length<=U)return u;let l=h.value.index-Math.floor(U/2);return l=Math.max(0,Math.min(l,u.length-U)),u.slice(l,l+U)});B(R,u=>w(u),{immediate:!0}),B(o,(u,l)=>{l!==null&&u!==null&&y.value!==null&&y.value.expectJump(l)},{flush:"pre"}),B(o,(u,l)=>{l!==null&&u!==null&&xe(()=>{y.value!==null&&y.value.fitView()})}),B(v,u=>{u!==null&&(k.value=k.value+1,window.clearTimeout(O),A.value=u.isCorrect?"ok":"fail",O=window.setTimeout(()=>{A.value=""},dt))}),B(n,X),B(P,X);async function X(){if(n.value===null||P.value===""||n.value.id===W&&p.value.includes(R.value))return;W=n.value.id;const u=await Se(n.value.id,P.value);if(u===null)return;const l=[],g={};for(const F of u)l.push(F.id),g[F.id]=F.isCorrect;p.value=l,m.value=g}function G(u){u!==null&&a.push({name:"solution",params:{id:u}})}function fe(){n.value===null||o.value===null||(Be(n.value.id,o.value),a.push({name:"task",params:{id:n.value.id}}))}function pe(u){return u instanceof HTMLInputElement||u instanceof HTMLTextAreaElement}function Y(u){h.value===null||pe(u.target)||u.ctrlKey||u.metaKey||(u.key==="ArrowLeft"?G(h.value.previous):u.key==="ArrowRight"&&G(h.value.next))}return ge(()=>{window.addEventListener("keydown",Y)}),ye(()=>{window.removeEventListener("keydown",Y),window.clearTimeout(O)}),(u,l)=>(f(),_("main",Qe,[d(n)===null&&d(x)?(f(),_("p",je,[...l[4]||(l[4]=[c("span",{class:"solution-page__loader","aria-hidden":"true"},[c("span"),c("span"),c("span")],-1),E(" Загружаю решение… ",-1)])])):d(L)!==null?(f(),_("div",Je,[c("span",null,I(d(Re)(d(L))),1),d(re)(d(L))?(f(),$(d(ee),{key:0,size:"sm",to:{name:"solutions"}},{default:b(()=>[...l[5]||(l[5]=[E(" К моим решениям ",-1)])]),_:1})):(f(),$(d(ee),{key:1,size:"sm",onClick:l[0]||(l[0]=g=>d(w)(R.value))},{default:b(()=>[...l[6]||(l[6]=[E("Повторить",-1)])]),_:1}))])):d(i)?(f(),_("p",We," Это решение задачи на написание кода или задачи, которой больше нет. Такие решения новый сайт пока не открывает. ")):d(n)!==null?(f(),_("div",Xe,[M(d(Te),{view:d(n),hints:[],marks:ue.value},{top:b(()=>[M(d(we),{to:{name:"solutions"}},{default:b(()=>[...l[7]||(l[7]=[E("Мои решения",-1)])]),_:1})]),_:1},8,["view","marks"]),c("section",Ye,[l[13]||(l[13]=c("h2",{id:"solution-page-answer-title",class:"solution-page__hidden-title"},"Ваше решение",-1)),c("div",{class:D(["solution-page__stage",{"solution-page__stage--busy":d(x)}])},[M(z,{name:"solution-swap",mode:"out-in"},{default:b(()=>[t.value&&S.value!==null?(f(),$(ze,{key:"diff",diff:S.value},null,8,["diff"])):d(o)!==null?(f(),_("div",Ze,[M(d(be),{ref_key:"canvas",ref:y,graph:d(o),readonly:""},null,8,["graph"])])):(f(),_("p",et,"Решение не нашлось на сервере."))]),_:1}),h.value!==null?(f(),_("nav",tt,[c("button",{type:"button",class:"solution-page__arrow",disabled:h.value.previous===null,title:"Предыдущая попытка (←)","aria-label":"Предыдущая попытка",onClick:l[1]||(l[1]=g=>G(h.value.previous))},[...l[8]||(l[8]=[c("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[c("path",{d:"M15 6 L9 12 L15 18"})],-1)])],8,st),c("div",ot,[c("span",lt," Попытка "+I(h.value.index+1)+" из "+I(h.value.total),1),c("span",at,[(f(!0),_(q,null,K(ce.value,g=>(f(),$(d(te),{key:g,class:D(["solution-page__nav-dot",{"solution-page__nav-dot--ok":m.value[g]===!0,"solution-page__nav-dot--current":g===R.value}]),to:{name:"solution",params:{id:g}},"aria-label":"Попытка "+(p.value.indexOf(g)+1)},null,8,["class","to","aria-label"]))),128))])]),c("button",{type:"button",class:"solution-page__arrow",disabled:h.value.next===null,title:"Следующая попытка (→)","aria-label":"Следующая попытка",onClick:l[2]||(l[2]=g=>G(h.value.next))},[...l[9]||(l[9]=[c("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[c("path",{d:"M9 6 L15 12 L9 18"})],-1)])],8,nt)])):T("",!0),c("div",it,[S.value!==null?(f(),_("button",{key:0,type:"button",class:D(["solution-page__tool",{"solution-page__tool--on":t.value}]),"aria-pressed":t.value,onClick:l[3]||(l[3]=g=>t.value=!t.value)},[...l[10]||(l[10]=[c("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[c("path",{d:"M7 4 V20 M17 4 V20 M4 8 H10 M14 16 H20"})],-1),E(" Что я изменил ",-1)])],10,rt)):T("",!0),d(o)!==null?(f(),_("button",{key:1,type:"button",class:"solution-page__tool",onClick:fe},[...l[11]||(l[11]=[c("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[c("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1),E(" Продолжить с этого решения ",-1)])])):T("",!0),M(d(te),{class:"solution-page__tool solution-page__tool--main",to:{name:"task",params:{id:d(n).id}}},{default:b(()=>[...l[12]||(l[12]=[E(" Решить заново ",-1)])]),_:1},8,["to"])]),M(z,{name:"solution-card"},{default:b(()=>[t.value&&S.value!==null?(f(),_("ul",ut,[(f(!0),_(q,null,K(de.value,g=>(f(),_("li",{key:g},I(g),1))),128))])):T("",!0)]),_:1}),M(z,{name:"solution-card",mode:"out-in"},{default:b(()=>[d(v)!==null?(f(),$(d(Le),{key:k.value,class:"solution-page__result",result:d(v),"success-title":"Решение верное","failure-title":"Решение неверное"},null,8,["result"])):T("",!0)]),_:1}),A.value!==""?(f(),_("div",{key:"flash-"+k.value,class:D(["solution-page__flash","solution-page__flash--"+A.value]),"aria-hidden":"true"},null,2)):T("",!0)],2)])])):T("",!0)]))}}),Lt=ie(ct,[["__scopeId","data-v-63bf62e9"]]);export{Lt as default};
