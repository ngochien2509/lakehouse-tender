(globalThis.webpackChunksuperset=globalThis.webpackChunksuperset||[]).push([[7316],{31746(e,t,l){var r={"./langAR":[95380,[5380]],"./langAR.js":[95380,[5380]],"./langCS":[64053,[4053]],"./langCS.js":[64053,[4053]],"./langDE":[87020,[7020]],"./langDE.js":[87020,[7020]],"./langEN":[45764,[]],"./langEN.js":[45764,[]],"./langES":[61591,[1591]],"./langES.js":[61591,[1591]],"./langFA":[78510,[8510]],"./langFA.js":[78510,[8510]],"./langFI":[9702,[9702]],"./langFI.js":[9702,[9702]],"./langFR":[51515,[1515]],"./langFR.js":[51515,[1515]],"./langHU":[45888,[5888]],"./langHU.js":[45888,[5888]],"./langIT":[48378,[8378]],"./langIT.js":[48378,[8378]],"./langJA":[1626,[1626]],"./langJA.js":[1626,[1626]],"./langKO":[95401,[5401]],"./langKO.js":[95401,[5401]],"./langNL":[13985,[3985]],"./langNL.js":[13985,[3985]],"./langPL":[39271,[9271]],"./langPL.js":[39271,[9271]],"./langPT-br":[43620,[3620]],"./langPT-br.js":[43620,[3620]],"./langRO":[28079,[460]],"./langRO.js":[28079,[460]],"./langRU":[69118,[6737]],"./langRU.js":[69118,[6737]],"./langSI":[72603,[2603]],"./langSI.js":[72603,[2603]],"./langSV":[46746,[6746]],"./langSV.js":[46746,[6746]],"./langTH":[90703,[703]],"./langTH.js":[90703,[703]],"./langTR":[26841,[6841]],"./langTR.js":[26841,[6841]],"./langUK":[82335,[2335]],"./langUK.js":[82335,[2335]],"./langVI":[10102,[102]],"./langVI.js":[10102,[102]],"./langZH":[23073,[]],"./langZH.js":[23073,[]]};function n(e){try{if(!l.o(r,e))return Promise.resolve().then(()=>{var t=Error("Cannot find module '"+e+"'");throw t.code="MODULE_NOT_FOUND",t})}catch(e){return Promise.reject(e)}var t=r[e],n=t[0];return Promise.all(t[1].map(l.e)).then(()=>l(n))}n.keys=()=>Object.keys(r),n.id=31746,e.exports=n},37316(e,t,l){"use strict";l.r(t),l.d(t,{default:()=>p});var r=l(2445),n=l(24002),a=l(27124),i=l(62666),o=l(65802),s=l(18349),c=l(50267),u=l(11005),d=l(17206),h=l(85614),f=l(25981);function g(){return(g=Object.assign||function(e){for(var t=1;t<arguments.length;t++){var l=arguments[t];for(var r in l)Object.prototype.hasOwnProperty.call(l,r)&&(e[r]=l[r])}return e}).apply(this,arguments)}let m=(0,s.gV)(),p=(0,h.styled)(function(e){let{className:t="",headerFormatter:l=m,formatTime:s=(0,c.mo)(u.M),headerFontSize:p=.3,kickerFontSize:y=.1,metricNameFontSize:v=.125,showMetricName:b=!0,mainColor:x=d.a1,showTimestamp:S=!1,showTrendLine:T=!1,startYAxisAtZero:j=!0,subheader:N="",subheaderFontSize:A=.125,subtitleFontSize:E=.125,timeRangeFixed:k=!1}=e,w=function(e,t){if(null==e)return{};var l,r,n={},a=Object.getOwnPropertyNames(e);for(r=0;r<a.length;r++)!(t.indexOf(l=a[r])>=0)&&Object.prototype.propertyIsEnumerable.call(e,l)&&(n[l]=e[l]);return n}(e,["className","headerFormatter","formatTime","headerFontSize","kickerFontSize","metricNameFontSize","showMetricName","mainColor","showTimestamp","showTrendLine","startYAxisAtZero","subheader","subheaderFontSize","subtitleFontSize","timeRangeFixed"]),O=(0,h.useTheme)(),[F,R]=(0,n.useState)(!1),z=(0,n.useRef)(null),L=(0,n.useRef)(null),I=(0,n.useRef)(null),M=(0,n.useRef)(null),U=(0,n.useRef)(null);(0,n.useEffect)(()=>{let e=setTimeout(()=>{R(!0)},0);return()=>clearTimeout(e)},[]),(0,n.useEffect)(()=>{},[w.height,T]);let $=()=>{let e=`superset-legacy-chart-big-number ${t} ${w.bigNumberFallback?"is-fallback-value":""}`;return T?e:`${e} no-trendline`},C=()=>{let e=document.createElement("div");return e.className=$(),e.style.position="absolute",e.style.opacity="0",e},Y=()=>{let{bigNumberFallback:e}=w;return s&&e&&!S?(0,r.Y)("span",{className:"alert alert-warning",role:"alert",title:(0,a.t)("Last available value seen on %s",s(e[0])),children:(0,a.t)("Not up to date")}):null},P=e=>{let{metricName:t,width:l}=w;if(!b||!t)return null;let n=C();document.body.append(n);let a=(0,i.A)({text:t,maxWidth:l,maxHeight:e,className:"metric-name",container:n});return n.remove(),(0,r.Y)("div",{ref:z,className:"metric-name",style:{fontSize:a,height:"auto"},children:t})},D=e=>{let{timestamp:t,width:l}=w;if(!s||!S||"string"==typeof t||"bigint"==typeof t||"boolean"==typeof t)return null;let n=null===t?"":s(t),a=C();document.body.append(a);let o=(0,i.A)({text:n,maxWidth:l,maxHeight:e,className:"kicker",container:a});return a.remove(),(0,r.Y)("div",{ref:L,className:"kicker",style:{fontSize:o,height:"auto"},children:n})},H=e=>{let t,n,{bigNumber:o,width:s,colorThresholdFormatters:c,onContextMenu:u}=w;if(null==o)t=(0,a.t)("No data");else if("number"==typeof o)t=l(o);else{let e=Number(o);t=Number.isNaN(e)?String(o):l(e)}Array.isArray(c)&&c.length>0?c.forEach(e=>{let t=!!o&&e.getColorFromValue(o);t&&(n=t)}):n=O.colorText;let d=C();document.body.append(d);let h=(0,i.A)({text:t,maxWidth:.9*s,maxHeight:e,className:"header-line",container:d});return d.remove(),(0,r.Y)("div",{ref:I,className:"header-line",style:{display:"flex",alignItems:"center",fontSize:h,height:"auto",color:n},onContextMenu:e=>{u&&(e.preventDefault(),u(e.nativeEvent.clientX,e.nativeEvent.clientY))},children:t})},V=e=>{let{width:t}=w,l=0;if(N){let n=C();document.body.append(n);try{l=(0,i.A)({text:N,maxWidth:.9*t,maxHeight:e,className:"subheader-line",container:n})}finally{n.remove()}return(0,r.Y)("div",{ref:M,className:"subheader-line",style:{fontSize:l,height:e},children:N})}return null},K=e=>{let{subtitle:t,width:l,bigNumber:n,bigNumberFallback:o}=w,s=0,c=(0,a.t)("No data after filtering or data is NULL for the latest time record"),u=(0,a.t)("Try applying different filters or ensuring your datasource has data"),d=t;if(null===n&&(d=t||(o?u:c)),d){let t=C();return document.body.append(t),s=(0,i.A)({text:d,maxWidth:.9*l,maxHeight:e,className:"subtitle-line",container:t}),t.remove(),(0,r.Y)(r.FK,{children:(0,r.Y)("div",{ref:U,className:"subtitle-line subheader-line",style:{fontSize:`${s}px`,height:e},children:d})})}return null},W=e=>{let t;return!!F&&(t=[z,L,I,M,U].filter(e=>e.current)).reduce((e,l,r)=>{var n;return e+((null==(n=l.current)?void 0:n.offsetHeight)||0)+8*(r<t.length-1)},0)>e},{height:X}=w,Z=$();if(T){let e=Math.floor(.3*X),t=X-e,l=W(t);return(0,r.FD)("div",{className:Z,children:[(0,r.FD)("div",{className:"text-container",style:g({height:t},l?{display:"block",boxSizing:"border-box",overflowX:"hidden",overflowY:"auto",width:"100%"}:{}),children:[Y(),P(Math.ceil(.7*(v||0)*X)),D(Math.ceil(.7*(y||0)*X)),H(Math.ceil(.7*p*X)),V(Math.ceil(.7*A*X)),K(Math.ceil(.7*E*X))]}),(e=>{let{width:t,trendLineData:l,echartOptions:n,refs:a,onContextMenu:i,formData:s,xValueFormatter:c}=w;return(null==l?void 0:l.some(e=>null!==e[1]))?n&&(0,r.Y)(f.A,{refs:a,width:Math.floor(t),height:e,echartOptions:n,eventHandlers:{contextmenu:e=>{if(i){e.event.stop();let{data:t}=e;if(t){let l=e.event.event,r=[];r.push({col:(null==s?void 0:s.xAxis)===o.Tf?null==s?void 0:s.granularitySqla:null==s?void 0:s.xAxis,grain:null==s?void 0:s.timeGrainSqla,op:"==",val:t[0],formattedVal:null==c?void 0:c(t[0])}),i(l.clientX,l.clientY,{drillToDetail:r})}}}},vizType:null==s?void 0:s.vizType}):null})(e)]})}let B=W(X);return(0,r.Y)("div",{className:Z,style:g({height:X},B?{display:"block",boxSizing:"border-box",overflowX:"hidden",overflowY:"auto",width:"100%"}:{}),children:(0,r.FD)("div",{className:"text-container",children:[Y(),P((v||0)*X),D((y||0)*X),H(Math.ceil(p*X)),V(Math.ceil(A*X)),K(Math.ceil(E*X))]})})})`
  ${({theme:e})=>`
    font-family: ${e.fontFamily};
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;

    &.no-trendline .subheader-line {
      padding-bottom: 0.3em;
    }

    .text-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;
      .alert {
        font-size: ${e.fontSizeSM};
        margin: -0.5em 0 0.4em;
        line-height: 1;
        padding: ${e.sizeUnit}px;
        border-radius: ${e.borderRadius}px;
      }
    }

    .kicker {
      line-height: 1em;
      margin-bottom: ${2*e.sizeUnit}px;
    }

    .metric-name {
      line-height: 1em;
      margin-bottom: ${2*e.sizeUnit}px;
    }

    .header-line {
      position: relative;
      line-height: 1em;
      white-space: nowrap;
      margin-bottom:${2*e.sizeUnit}px;
      span {
        position: absolute;
        bottom: 0;
      }
    }

    .subheader-line {
      line-height: 1em;
      margin-bottom: ${2*e.sizeUnit}px;
    }

    .subtitle-line {
      line-height: 1em;
      margin-bottom: ${2*e.sizeUnit}px;
    }

    &.is-fallback-value {
      .kicker,
      .header-line,
      .subheader-line {
        opacity: 60%;
      }
    }
  `}
`},25981(e,t,l){"use strict";l.d(t,{A:()=>W});var r=l(2445),n=l(24002),a=l(61225),i=l(85614),o=l(3087),s=l(53080),c=l(92351),u=l(42900),d=l(51719),h=l(17979),f=l(74508),g=l(61030),m=l(45567),p=l(49714),y=l(11734),v=l(80491),b=l(25652),x=l(73900),S=l(32003),T=l(44710),j=l(31441),N=l(12458),A=l(39539),E=l(5553),k=l(45967),w=l(40830),O=l(45620),F=l(39838),R=l(42998),z=l(69380),L=l(25384),I=l(6641),M=l(74064),U=l(28540),$=l(35278),C=l(94535),Y=l(6924),P=l.n(Y),D=l(11331),H=l.n(D);function V(e,t,l,r,n,a,i){try{var o=e[a](i),s=o.value}catch(e){l(e);return}o.done?t(s):Promise.resolve(s).then(r,n)}let K=i.styled.div`
  height: ${({height:e})=>e};
  width: ${({width:e})=>e};
`;(0,o.Y)([A.a,u.a,d.a,h.a,f.a,g.a,m.a,p.a,y.a,v.a,b.a,x.a,S.a,T.a,j.a,N.a,E.a,k.a,w.a,O.a,F.a,R.a,z.a,L.a,I.a,M.a,U.a,$._]);let W=(0,n.forwardRef)(function({width:e,height:t,echartOptions:o,eventHandlers:u,zrEventHandlers:d,selectedValues:h={},refs:f,vizType:g},m){let p=(0,i.useTheme)(),y=(0,n.useRef)(null);f&&(f.divRef=y);let[v,b]=(0,n.useState)(!1),x=(0,n.useRef)(),S=(0,n.useMemo)(()=>Object.keys(h)||[],[h]),T=(0,n.useRef)([]);(0,n.useImperativeHandle)(m,()=>({getEchartInstance:()=>x.current}));let j=(0,a.d4)(e=>{var t,l;return null!=(t=null==e||null==(l=e.common)?void 0:l.locale)?t:C.Xn}).toUpperCase(),N=(0,a.d4)(e=>{var t;return!!(null==e||null==(t=e.dashboardState)?void 0:t.isRefreshing)}),A=(0,n.useCallback)(({width:e,height:t})=>{x.current&&x.current.resize({width:e,height:t})},[]);return(0,n.useEffect)(()=>{var r;(r=function*(){let e;try{e=yield l(31746)(`./lang${j}`)}catch(e){}return null==e?void 0:e.default},function(){var e=this,t=arguments;return new Promise(function(l,n){var a=r.apply(e,t);function i(e){V(a,l,n,i,o,"next",e)}function o(e){V(a,l,n,i,o,"throw",e)}i(void 0)})})().then(l=>{l&&(0,s.E)(j,l),y.current&&(x.current||(x.current=(0,c.Ts)(y.current,null,{locale:j})),A({width:e,height:t}),b(!0))})},[j,e,t,A]),(0,n.useEffect)(()=>{if(v){var e,t,l;let r;Object.entries(u||{}).forEach(([e,t])=>{var l,r;null==(l=x.current)||l.off(e),null==(r=x.current)||r.on(e,t)}),Object.entries(d||{}).forEach(([e,t])=>{var l,r;null==(l=x.current)||l.getZr().off(e),null==(r=x.current)||r.getZr().on(e,t)});let n=function(...e){let t=(e,l)=>Array.isArray(l)?l:Array.isArray(e)&&H()(l)?e.map(e=>H()(e)?P()({},e,l,t):e):void 0;return P()({},...e,t)}((r={textStyle:{color:p.colorText,fontFamily:p.fontFamily},title:{textStyle:{color:p.colorText}},legend:{textStyle:{color:p.colorTextSecondary},pageTextStyle:{color:p.colorTextSecondary},pageIconColor:p.colorTextSecondary,pageIconInactiveColor:p.colorTextDisabled,inactiveColor:p.colorTextDisabled},tooltip:{backgroundColor:p.colorBgContainer,textStyle:{color:p.colorText}},axisPointer:{lineStyle:{color:p.colorPrimary},label:{color:p.colorText}}},(null==o?void 0:o.xAxis)&&(r.xAxis={axisLine:{lineStyle:{color:p.colorSplit}},axisLabel:{color:p.colorTextSecondary},splitLine:{lineStyle:{color:p.colorSplit}},minorSplitLine:{lineStyle:{color:p.colorBorderSecondary}}}),(null==o?void 0:o.yAxis)&&(r.yAxis={axisLine:{lineStyle:{color:p.colorSplit}},axisLabel:{color:p.colorTextSecondary},splitLine:{lineStyle:{color:p.colorSplit}},minorSplitLine:{lineStyle:{color:p.colorBorderSecondary}}}),r),o,p.echartsOptionsOverrides||{},g&&(null==(e=p.echartsOptionsOverridesByChartType)?void 0:e[g])||{},N?{animation:!1,animationDuration:0}:{}),a=!N;null==(t=x.current)||t.dispatchAction({type:"hideTip"}),null==(l=x.current)||l.setOption(n,{notMerge:a,replaceMerge:a?void 0:["series"],lazyUpdate:!1})}},[v,o,u,d,p,g]),(0,n.useEffect)(()=>{v&&N&&x.current&&(x.current.dispatchAction({type:"hideTip"}),x.current.dispatchAction({type:"updateAxisPointer",currTrigger:"leave"}))},[v,N]),(0,n.useEffect)(()=>()=>{var e;return null==(e=x.current)?void 0:e.dispose()},[]),(0,n.useEffect)(()=>{x.current&&(x.current.dispatchAction({type:"downplay",dataIndex:T.current.filter(e=>!S.includes(e))}),S.length&&x.current.dispatchAction({type:"highlight",dataIndex:S}),T.current=S)},[S]),(0,n.useLayoutEffect)(()=>{A({width:e,height:t})},[e,t,A]),(0,r.Y)(K,{ref:y,height:t,width:e})})}}]);