import{K as U,A as P,L as O,M as R,r as p,d as j,c as d,a as s,t as C,b as L,f as t,U as Z,w as m,e as y,j as h,o as r,_ as J,p as x,R as D,g as Ee,i as $,B as Ce,n as Me,x as I,m as w,k as Le,T as Se,F as Ne,y as Ie,D as De,q as Re,u as Ge}from"./index-Bo24wGEz.js";import{s as Be,c as Ae}from"./GraphRulesForm.vue_vue_type_style_index_0_scoped_e6436179_lang-y2muUypB.js";import{c as $e}from"./taskAccess-CzjBTuDa.js";import{T as Ue,G as Pe}from"./GuidedTour-Cz6iaARM.js";import{a as Oe}from"./recentTasks-BRs1sGTr.js";import{U as He}from"./UiCheckbox-DxYwcao6.js";import{G as qe}from"./GraphEditor-Dp95QtfT.js";import{T as ze}from"./TaskCondition-Cra70ANv.js";import{t as Ke,a as Fe,C as Ve,s as Qe,b as We,c as Ze,d as je}from"./taskView-suiaqzea.js";import"./getSolutionGraph-C5uxEWfE.js";import{t as Je}from"./answerHandoff-Deutdsrx.js";import{c as ue}from"./createId-UFxoC52X.js";import{t as ce}from"./backendFormat-StQ5lyPm.js";import"./tourRequests-D7BRSifP.js";import"./UiTooltip-CR6J5BIl.js";import"./GraphCanvas-BDg5Gbhe.js";import"./UiTextField-DMahZ9og.js";import"./downloadBlob-CiOTTWno.js";import"./graphImage-CXkKfmxx.js";import"./graphFile-lKbCGofl.js";const Xe=4,de=["Верно!","В точку!","Граф сошёлся!"],ke=["Решение то же — и результат тот же. Попробуйте что-нибудь поменять.","Проверка не устала, просто решение не изменилось 🙂","Если нажимать сильнее, результат всё равно не поменяется.","Вершины переглянулись и промолчали."],Ye="Пустой граф — смелое решение, но, похоже, не то.";function et(e){const o=[];for(let l=0;l<e;l++){const c=Math.PI+Math.PI*(l+.5)/e,n=70+l*37%60;o.push({dx:Math.round(Math.cos(c)*n),dy:Math.round(Math.sin(c)*n),delay:l%4*40,color:l%Xe,size:6+l%3*2})}return o}function tt(e){return de[e%de.length]}function at(e){return e<1?"":ke[(e-1)%ke.length]}function st(e){return e===0?Ye:""}function X(e){if(!(e instanceof U))return"";const o=e.graphQLErrors[0];if(o===void 0)return"";const l=o.extensions?.classification;return typeof l=="string"?l:""}function pe(e){return e instanceof U&&!!e.networkError}function nt(e){return pe(e)?"Нет связи с сервером.":X(e)==="NOT_FOUND"?"Такой задачи нет. Возможно, её удалили.":"Не получилось загрузить задачу."}function lt(e){return X(e)==="NOT_FOUND"}function ot(e){if(pe(e))return"Нет связи с сервером. Решение осталось на месте, попробуйте ещё раз.";const o=X(e);return o==="UNAUTHORIZED"?"Войдите, чтобы проверить решение.":o==="BAD_REQUEST"&&e instanceof U?"Сервер не принял решение: "+e.graphQLErrors[0].message:"Не получилось проверить решение, попробуйте позже."}const rt=P(`
  mutation SolveTaskGraph($solution: SolutionGraphInput!) {
    solveTaskGraph(solution: $solution) {
      id
      isCorrect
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
`);function it(e){for(const o of e.checks)if(o.pluginType==="GRAPH_NEW_GRAPH")return!0;return!1}function ut(e,o){const l=[];return e.graph!==null&&it(e)&&l.push(ce(e.graph,ue())),l.push(ce(o,ue())),l}function ct(){const e=p(!1),o=R(null),l=R(null);async function c(u,g){e.value=!0,o.value=null,l.value=null;try{const{data:b}=await O.mutate({mutation:rt,variables:{solution:{taskId:u.id,graphs:ut(u,g)}}}),f=b?.solveTaskGraph;if(!f){l.value=new Error("Пустой ответ сервера");return}o.value=Ke(f.isCorrect,f.pluginResults??[],u)}catch(b){l.value=b}finally{e.value=!1}}function n(){o.value=null,l.value=null}return{checking:e,result:o,error:l,check:c,clear:n}}const dt=P(`
  query GetTask($id: ID!) {
    getTask(id: $id) {
      __typename
      id
      name
      description
      category
      author {
        id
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
  }
`);function kt(){const e=R(null),o=p(""),l=p(!1),c=p(!1),n=R(null);let u=0;async function g(b){u=u+1;const f=u;c.value=!0,n.value=null,e.value=null,o.value="",l.value=!1;try{const{data:v}=await O.query({query:dt,variables:{id:b},fetchPolicy:"network-only"});if(f!==u)return;const k=v.getTask;o.value=k.author?k.author.id:"";const _=Fe(k);_===null?l.value=!0:e.value=_}catch(v){f===u&&(n.value=v)}finally{f===u&&(c.value=!1)}}return{view:e,authorId:o,isUnsupported:l,loading:c,error:n,load:g}}const pt=P(`
  query GetNextTasks($category: String, $pageSize: Int!) {
    getAllTasks(
      request: {
        pagination: { page: 0, pageSize: $pageSize }
        filter: { category: $category, taskType: GRAPH }
      }
    ) {
      items {
        id
        name
      }
    }
  }
`);function vt(e,o,l){const c=[];for(const u of e)u.id!==o&&c.push(u);if(c.length===0)return null;const n=Math.min(Math.floor(l*c.length),c.length-1);return c[n]}const ft=30;function _t(){const e=R(null);async function o(l,c){e.value=null;try{const{data:n}=await O.query({query:pt,variables:{category:c.trim()===""?null:c.trim(),pageSize:ft}}),u=[];for(const g of n.getAllTasks.items??[])u.push({id:g.id,name:g.name});e.value=vt(u,l,Math.random())}catch{e.value=null}}return{next:e,load:o}}const mt=P(`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`);function gt(e){if(!(e instanceof U))return"Не получилось удалить задачу. Попробуйте позже.";if(e.networkError)return"Нет связи с сервером. Задача не удалена.";const o=e.graphQLErrors[0],l=o===void 0?"":o.extensions?.classification;return l==="FORBIDDEN"?"Удалить задачу может только её автор или администратор.":l==="NOT_FOUND"?"Задачи уже нет — возможно, её удалили раньше.":"Не получилось удалить задачу. Попробуйте позже."}const ht={class:"task-delete"},yt={key:1,class:"task-delete__confirm",role:"alert"},Tt={class:"task-delete__actions"},wt={key:2,class:"task-delete__error",role:"alert"},xt=j({__name:"TaskDeleteButton",props:{taskId:{},taskName:{}},emits:["deleted"],setup(e,{emit:o}){const l=e,c=o,n=p(!1),u=p(!1),g=p("");async function b(){u.value=!0,g.value="";try{await O.mutate({mutation:mt,variables:{id:l.taskId}}),c("deleted")}catch(f){g.value=gt(f),n.value=!1}finally{u.value=!1}}return(f,v)=>(r(),d("div",ht,[n.value?(r(),d("div",yt,[s("span",null," Удалить «"+C(e.taskName)+"»? Попытки студентов останутся без задачи. Отменить нельзя. ",1),s("div",Tt,[L(t(Z),{variant:"danger",size:"sm",loading:u.value,onClick:b},{default:m(()=>[...v[2]||(v[2]=[y(" Удалить ",-1)])]),_:1},8,["loading"]),L(t(Z),{size:"sm",disabled:u.value,onClick:v[1]||(v[1]=k=>n.value=!1)},{default:m(()=>[...v[3]||(v[3]=[y("Отмена",-1)])]),_:1},8,["disabled"])])])):(r(),d("button",{key:0,type:"button",class:"task-delete__open",onClick:v[0]||(v[0]=k=>n.value=!0)}," Удалить задачу ")),g.value!==""?(r(),d("p",wt,C(g.value),1)):h("",!0)]))}}),bt=J(xt,[["__scopeId","data-v-12021542"]]),Et=j({__name:"TaskEditLink",props:{taskId:{}},setup(e){return(o,l)=>(r(),x(t(D),{class:"task-edit-link",to:{name:"task-edit",params:{id:e.taskId}}},{default:m(()=>[...l[0]||(l[0]=[s("svg",{class:"task-edit-link__icon",viewBox:"0 0 16 16","aria-hidden":"true"},[s("path",{d:"M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z M9.6 4.4 L11.6 6.4"})],-1),y(" Изменить задачу ",-1)])]),_:1},8,["to"]))}}),Ct=J(Et,[["__scopeId","data-v-b3f52bdf"]]),Mt={class:"task-page"},Lt={key:0,class:"task-page__message"},St={key:1,class:"task-page__message task-page__message--error",role:"alert"},Nt={key:2,class:"task-page__message"},It={key:3,class:"task-page__body"},Dt=["disabled","aria-busy"],Rt={key:0,viewBox:"0 0 24 24","aria-hidden":"true"},Gt={key:1,viewBox:"0 0 24 24","aria-hidden":"true"},Bt={class:"task-page__answer","aria-labelledby":"task-page-answer-title"},At={class:"task-page__tools"},$t={key:1,class:"task-page__divider","aria-hidden":"true"},Ut={class:"task-page__check"},Pt={class:"task-page__next-words"},Ot={class:"task-page__next-name"},Ht={key:"error",class:"task-page__check-error",role:"alert"},qt={class:"task-page__check-row"},zt=["aria-busy"],Kt={class:"task-page__check-icon","aria-hidden":"true"},Ft={key:0,class:"task-page__check-dots"},Vt={key:1,viewBox:"0 0 24 24"},Qt={key:2,viewBox:"0 0 24 24"},Wt={key:1,class:"task-page__scan","aria-hidden":"true"},Zt=1400,jt=600,Jt=j({__name:"TaskPage",setup(e){const o=et(18),l=Re(),c=Ge(),{view:n,authorId:u,isUnsupported:g,loading:b,error:f,load:v}=kt(),{checking:k,result:_,error:Y,check:ve,clear:ee}=ct(),fe=Ee(),{next:G,load:_e}=_t(),te=w(()=>$e(fe.user,u.value));function me(){c.push({name:"tasks"})}const T=p(Ae(!1)),S=p(0),B=p(0),H=p(0),q=p(0),E=p(""),M=p(0),z=p(!1),K=p(null);let F=0,V=0;const ae=w(()=>String(l.params.id)),ge=w(()=>n.value===null?[]:We(n.value)),se=w(()=>n.value!==null&&Ze(n.value)),ne=w(()=>Y.value===null?"":ot(Y.value)),he=w(()=>n.value===null?{}:je(n.value,_.value)),N=w(()=>_.value!==null&&_.value.isCorrect),ye=w(()=>tt(Math.max(H.value-1,0))),Te=w(()=>{if(_.value===null||_.value.isCorrect)return"";const i=at(B.value);return i!==""?i:st(T.value.vertices.length)}),le=w(()=>k.value?"Проверяю":N.value?"Решено верно":"Проверить решение");$(ae,i=>v(i),{immediate:!0}),$(n,i=>{if(oe(),i!==null){Oe({id:i.id,name:i.name});const a=Je(i.id);a!==null&&(T.value=a,S.value=S.value+1)}}),$(T,()=>{ee(),B.value=0}),$(_,i=>{i!==null&&(q.value=q.value+1,i.isCorrect?(n.value!==null&&_e(n.value.id,n.value.category),H.value=H.value+1,Q("success"),K.value!==null&&K.value.playWave()):Q("error"))});function Q(i){window.clearTimeout(F),E.value=i,M.value=M.value+1,F=window.setTimeout(()=>{E.value=""},Zt)}function oe(){n.value!==null&&(T.value=Qe(n.value),S.value=S.value+1)}function we(){oe(),window.clearTimeout(V),z.value=!0,V=window.setTimeout(()=>{z.value=!1},jt)}function xe(i){T.value=Be(T.value,i)}function W(){if(!(n.value===null||k.value)){if(_.value!==null&&!_.value.isCorrect){B.value=B.value+1,Q("error");return}ve(n.value,T.value)}}function re(i){i.key==="Enter"&&(i.ctrlKey||i.metaKey)&&(i.preventDefault(),W())}function be(i){const a=o[i];return{"--dx":a.dx+"px","--dy":a.dy+"px",width:a.size+"px",height:a.size+"px",animationDelay:a.delay+"ms"}}return Ce(()=>{window.addEventListener("keydown",re)}),Me(()=>{window.removeEventListener("keydown",re),window.clearTimeout(F),window.clearTimeout(V)}),(i,a)=>(r(),d("main",Mt,[t(b)?(r(),d("p",Lt,[...a[2]||(a[2]=[s("span",{class:"task-page__loader","aria-hidden":"true"},[s("span"),s("span"),s("span")],-1),y(" Загружаю задачу… ",-1)])])):t(f)!==null?(r(),d("div",St,[s("span",null,C(t(nt)(t(f))),1),t(lt)(t(f))?(r(),x(t(D),{key:0,to:{name:"tasks"}},{default:m(()=>[...a[3]||(a[3]=[y("К списку задач",-1)])]),_:1})):(r(),x(t(Z),{key:1,size:"sm",onClick:a[0]||(a[0]=A=>t(v)(ae.value))},{default:m(()=>[...a[4]||(a[4]=[y("Повторить",-1)])]),_:1}))])):t(g)?(r(),d("p",Nt," Это задача на написание кода. Такие задачи новый сайт пока не открывает. ")):t(n)!==null?(r(),d("div",It,[L(t(ze),{view:t(n),hints:ge.value,marks:he.value,checking:t(k)},{top:m(()=>[L(t(D),{class:"task-page__back",to:{name:"tasks"}},{default:m(()=>[...a[5]||(a[5]=[s("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[s("path",{d:"M15 6 L9 12 L15 18"})],-1),y(" Все задачи ",-1)])]),_:1})]),bottom:m(()=>[s("button",{type:"button",class:I(["task-page__side-check",{"task-page__side-check--solved":N.value&&!t(k)}]),disabled:t(k),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:W},[N.value&&!t(k)?(r(),d("svg",Rt,[...a[6]||(a[6]=[s("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Gt,[...a[7]||(a[7]=[s("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),s("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),s("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),s("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])])),y(" "+C(le.value),1)],10,Dt),te.value?(r(),x(Ct,{key:0,"task-id":t(n).id},null,8,["task-id"])):h("",!0),te.value?(r(),x(bt,{key:1,"task-id":t(n).id,"task-name":t(n).name,onDeleted:me},null,8,["task-id","task-name"])):h("",!0)]),_:1},8,["view","hints","marks","checking"]),s("section",Bt,[a[15]||(a[15]=s("h2",{id:"task-page-answer-title",class:"task-page__hidden-title"},"Ваше решение",-1)),(r(),x(t(qe),{ref_key:"editor",ref:K,key:S.value,graph:T.value,"onUpdate:graph":a[1]||(a[1]=A=>T.value=A),rules:t(n).rules,hints:!1,class:"task-page__editor"},{tools:m(()=>[s("div",At,[se.value?(r(),x(t(He),{key:0,"model-value":T.value.isDirected,label:"Ориентированный","onUpdate:modelValue":xe},null,8,["model-value"])):h("",!0),se.value?(r(),d("span",$t)):h("",!0),s("button",{type:"button",class:I(["task-page__tool",{"task-page__tool--spin":z.value}]),title:"Вернуть решение к началу",onClick:we},[...a[8]||(a[8]=[s("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[s("path",{d:"M4 12 A8 8 0 1 0 6.5 6.2"}),s("path",{d:"M4 4 V9 H9"})],-1),y(" Заново ",-1)])],2)])]),actions:m(()=>[s("div",Ut,[L(Se,{name:"task-page-card",mode:"out-in"},{default:m(()=>[t(_)!==null?(r(),x(t(Ve),{key:q.value,class:"task-page__result",result:t(_),"success-title":ye.value,note:Te.value,closable:"",onClose:t(ee)},Le({_:2},[t(_).isCorrect?{name:"actions",fn:m(()=>[t(G)!==null?(r(),x(t(D),{key:0,class:"task-page__next",to:{name:"task",params:{id:t(G).id}},title:t(G).name},{default:m(()=>[s("span",Pt,[a[9]||(a[9]=s("span",{class:"task-page__next-label"},"Следующая задача",-1)),s("span",Ot,C(t(G).name),1)]),a[10]||(a[10]=s("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},[s("path",{d:"M5 12 H19 M13 6 L19 12 L13 18"})],-1))]),_:1},8,["to","title"])):h("",!0),L(t(D),{class:"task-page__to-list",to:{name:"tasks"}},{default:m(()=>[...a[11]||(a[11]=[y(" К списку задач ",-1)])]),_:1})]),key:"0"}:void 0]),1032,["result","success-title","note","onClose"])):ne.value!==""?(r(),d("div",Ht,C(ne.value),1)):h("",!0)]),_:1}),s("div",qt,[E.value==="success"?(r(),d("span",{key:M.value,class:"task-page__sparks","aria-hidden":"true"},[(r(!0),d(Ne,null,Ie(t(o),(A,ie)=>(r(),d("span",{key:ie,class:I(["task-page__spark","task-page__spark--"+A.color]),style:De(be(ie))},null,6))),128))])):h("",!0),s("button",{type:"button",class:I(["task-page__check-button",{"task-page__check-button--busy":t(k),"task-page__check-button--solved":N.value&&!t(k),"task-page__check-button--shake-a":E.value==="error"&&M.value%2===0,"task-page__check-button--shake-b":E.value==="error"&&M.value%2===1}]),"aria-busy":t(k),title:"Проверить решение (Ctrl+Enter)",onClick:W},[s("span",Kt,[t(k)?(r(),d("span",Ft,[...a[12]||(a[12]=[s("span",null,null,-1),s("span",null,null,-1),s("span",null,null,-1)])])):N.value?(r(),d("svg",Vt,[...a[13]||(a[13]=[s("path",{d:"M5 12.5 L10 17.5 L19 7"},null,-1)])])):(r(),d("svg",Qt,[...a[14]||(a[14]=[s("circle",{cx:"6",cy:"17",r:"2.5"},null,-1),s("circle",{cx:"12",cy:"7",r:"2.5"},null,-1),s("circle",{cx:"18",cy:"17",r:"2.5"},null,-1),s("path",{d:"M7.3 14.8 L10.7 9.2 M13.3 9.2 L16.7 14.8 M8.5 17 H15.5"},null,-1)])]))]),y(" "+C(le.value),1)],10,zt)])])]),_:1},8,["graph","rules"])),E.value!==""?(r(),d("div",{key:"flash-"+M.value,class:I(["task-page__flash","task-page__flash--"+E.value]),"aria-hidden":"true"},null,2)):h("",!0),t(k)?(r(),d("div",Wt)):h("",!0)])])):h("",!0),t(n)!==null?(r(),x(t(Pe),{key:4,id:"task",steps:t(Ue),delay:1200},null,8,["steps"])):h("",!0)]))}}),ga=J(Jt,[["__scopeId","data-v-99e42427"]]);export{ga as default};
