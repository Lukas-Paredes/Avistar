import type { ColeccionLugares } from '../datos/tipos';
// El motor del mapa va dentro de la app (no se descarga): funciona sin internet.
import { MAPLIBRE_CSS, MAPLIBRE_JS } from './maplibre.generado';
// Mapa base de Chile (regiones, países vecinos, lagos grandes; Natural Earth, dominio público).
// Va dentro de la app y se ve cuando no hay internet. Sale de datos/procesados/mapa_base_chile.geojson.
import { MAPA_BASE_CHILE } from './mapaBase.generado';
// Relieve (sombra de cerros) de la zona piloto, Copernicus DEM. Va dentro de la app.
// Sale de datos/procesados/relieve.json (herramientas/relieve.py).
import { RELIEVE } from './relieve.generado';

// Mapa base: OpenFreeMap (datos de OpenStreetMap, uso comercial permitido, sin clave).
// Nunca usar tile.openstreetmap.org directo. Créditos visibles en la esquina del mapa.
export const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

/** Página HTML con el mapa. Se muestra dentro de un WebView (Android) o un iframe (web). */
export function mapaHtml(lugares: ColeccionLugares) {
  return `<!DOCTYPE html><html lang="es"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>${MAPLIBRE_CSS}</style>
<script>${MAPLIBRE_JS}</script>
<style>html,body,#m{margin:0;height:100%;font-family:sans-serif}</style>
</head><body><div id="m" role="application" aria-label="Mapa de lugares para ver aves"></div><script>
var lugares = ${JSON.stringify(lugares)};
var baseChile = ${JSON.stringify(MAPA_BASE_CHILE)};
var relieve = ${JSON.stringify(RELIEVE)};
function avisar(msg){var t=JSON.stringify(msg);
  if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(t)}else{window.parent.postMessage(t,'*')}}
var mapa = new maplibregl.Map({container:'m', style:'${ESTILO_MAPA}', center:[-72.6,-40.3], zoom:5.6,
  attributionControl:{compact:false}});
// Sin internet (común en parques): si el mapa en línea no carga, se usa el mapa de Chile
// que viene dentro de la app (regiones, vecinos, lagos) y los lugares se siguen viendo.
// Descarga detallada por parque: pendiente.
var MAR='#CFE0E6';
// Humedales en azul agua; parques, reservas y demás zonas en verde bosque.
var COLOR_LUGAR=['match',['get','tipo'],'humedal','#24607A','#1F4D3A'];
var estiloSinInternet={version:8,sources:{base:{type:'geojson',data:baseChile}},layers:[
  {id:'mar',type:'background',paint:{'background-color':MAR}},
  {id:'vecinos',type:'fill',source:'base',filter:['==',['get','capa'],'pais'],paint:{'fill-color':'#E6E2D8'}},
  {id:'chile',type:'fill',source:'base',filter:['==',['get','capa'],'region'],paint:{'fill-color':'#F3EEE1'}},
  {id:'lagos',type:'fill',source:'base',filter:['==',['get','capa'],'lago'],paint:{'fill-color':MAR}},
  {id:'limites',type:'line',source:'base',filter:['!=',['get','capa'],'lago'],paint:{'line-color':'#B5AA92','line-width':0.8}}
]};
var respaldo=false;
mapa.on('error', function(e){
  if(respaldo || mapa.isStyleLoaded()) return;
  respaldo=true;
  mapa.setStyle(estiloSinInternet);
});
// Relieve: las teselas vienen dentro de la app y se entregan por un protocolo propio,
// nunca desde internet. Donde no hay tesela (mar, fuera de la zona) va una imagen vacía.
var VACIA=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),function(c){return c.charCodeAt(0)}).buffer;
maplibregl.addProtocol('relieve', function(p){
  var b=relieve.teselas[p.url.replace('relieve://','')];
  return Promise.resolve({data: b ? Uint8Array.from(atob(b),function(c){return c.charCodeAt(0)}).buffer : VACIA});
});
function agregarRelieve(){
  if(mapa.getSource('relieve')) return;
  mapa.addSource('relieve',{type:'raster',tiles:['relieve://{z}/{x}/{y}'],tileSize:256,
    minzoom:relieve.zmin,maxzoom:relieve.zmax,bounds:relieve.caja,attribution:relieve.atribucion});
  // Debajo de los nombres del mapa en línea, si los hay.
  var capas=mapa.getStyle().layers, antes;
  for(var i=0;i<capas.length;i++){ if(capas[i].type==='symbol'){ antes=capas[i].id; break; } }
  mapa.addLayer({id:'relieve',type:'raster',source:'relieve',paint:{'raster-fade-duration':0}},antes);
}
var clicsListos=false;
mapa.on('style.load', function(){
  agregarRelieve();
  if(mapa.getSource('lugares')) return;
  mapa.addSource('lugares',{type:'geojson',data:lugares,
    attribution:'Áreas protegidas: BCN · Humedales y zonas: © colaboradores de OpenStreetMap (ODbL)'});
  mapa.addLayer({id:'relleno',type:'fill',source:'lugares',paint:{'fill-color':COLOR_LUGAR,'fill-opacity':0.35}});
  mapa.addLayer({id:'borde',type:'line',source:'lugares',paint:{'line-color':COLOR_LUGAR,'line-width':2}});
  var puntos={type:'FeatureCollection',features:lugares.features.map(function(f){
    return {type:'Feature',properties:f.properties,geometry:{type:'Point',coordinates:f.properties.centro}}})};
  mapa.addSource('centros',{type:'geojson',data:puntos});
  // Menos ruido: de lejos solo se ven parques y reservas; humedales y nombres aparecen al acercarse.
  var GRANDE=['match',['get','tipo'],['parque','reserva','monumento'],true,false];
  mapa.addLayer({id:'punto',type:'circle',source:'centros',filter:GRANDE,paint:{'circle-radius':['interpolate',['linear'],['zoom'],4,4,9,9],'circle-color':COLOR_LUGAR,'circle-stroke-color':'#fff','circle-stroke-width':2}});
  mapa.addLayer({id:'punto_chico',type:'circle',source:'centros',minzoom:8,filter:['!',GRANDE],paint:{'circle-radius':6,'circle-color':COLOR_LUGAR,'circle-stroke-color':'#fff','circle-stroke-width':1.5}});
  if(!respaldo) mapa.addLayer({id:'nombre',type:'symbol',source:'centros',minzoom:7.5,layout:{'text-field':['get','nombre'],'text-offset':[0,1.1],'text-anchor':'top','text-size':12,'text-max-width':9,'text-optional':true,'text-font':['Noto Sans Bold']},
    paint:{'text-color':'#1D2420','text-halo-color':'#fff','text-halo-width':2}});
  if(clicsListos){avisar({tipo:'listo'});return;}
  clicsListos=true;
  ['relleno','punto','punto_chico','nombre'].forEach(function(c){
    mapa.on('click',c,function(e){avisar({tipo:'lugar',id:e.features[0].properties.id})});
    mapa.on('mouseenter',c,function(){mapa.getCanvas().style.cursor='pointer'});
    mapa.on('mouseleave',c,function(){mapa.getCanvas().style.cursor=''});
  });
  avisar({tipo:'listo'});
});
var yo=null;
window.encuadrar=function(o,s,e,n){ mapa.fitBounds([[o,s],[e,n]],{padding:30,duration:800}); };
window.centrar=function(lon,lat,marcar,zoom){
  mapa.flyTo({center:[lon,lat],zoom:zoom||7.6});
  if(marcar){ if(yo) yo.remove(); yo=new maplibregl.Marker({color:'#8A4B12'}).setLngLat([lon,lat]).addTo(mapa); }
};
</script></body></html>`;
}
