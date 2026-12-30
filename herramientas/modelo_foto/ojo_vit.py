"""El "ojo" del reconocedor por foto: ViT-S/16 de Google Research, ya entrenado para mirar fotos en general.

Pesos oficiales de https://github.com/google-research/vision_transformer (licencia Apache 2.0, uso comercial
permitido), del conjunto "How to train your ViT?" (Steiner y otros, 2021), aprendidos con ImageNet-21k.
Aquí se arma la misma red en Keras y se le ponen esos pesos, para poder afinarla y pasarla a TensorFlow Lite.
"""
import pathlib
import urllib.request

import numpy as np
import tensorflow as tf

PESOS = "https://storage.googleapis.com/vit_models/augreg/S_16-i21k-300ep-lr_0.001-aug_light1-wd_0.03-do_0.0-sd_0.0.npz"


def bajar_pesos(carpeta: pathlib.Path) -> pathlib.Path:
    destino = carpeta / "vit_s16_i21k.npz"
    if not destino.exists():
        carpeta.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(PESOS, destino)
    return destino

K=tf.keras;L=K.layers
def vit(npz,tam,capas=12,dim=384,cab=6,rango=True):
  z=np.load(npz);g=tam//16
  pe=z['Transformer/posembed_input/pos_embedding'][0];pg=pe[1:].reshape(14,14,dim)
  if g!=14:pg=tf.image.resize(pg[None],(g,g),method='bicubic').numpy()[0]
  pos=np.concatenate([pe[:1],pg.reshape(-1,dim)])[None].astype('f4')
  class Tok(L.Layer):
    def build(s,sh):
      s.cls=s.add_weight(name='cls',shape=(1,1,dim));s.pos=s.add_weight(name='pos',shape=pos.shape)
    def call(s,x):
      return tf.concat([tf.tile(s.cls,[tf.shape(x)[0],1,1]),x],1)+s.pos
  ent=K.Input((tam,tam,3));x=L.Rescaling(1/127.5,offset=-1)(ent)
  x=L.Conv2D(dim,16,strides=16,name='parche')(x);x=L.Reshape((g*g,dim))(x);x=Tok(name='tok')(x)
  for b in range(capas):
    y=L.LayerNormalization(epsilon=1e-6,name=f'n1_{b}')(x);y=L.MultiHeadAttention(cab,dim//cab,name=f'at_{b}')(y,y);x=L.Add()([x,y])
    y=L.LayerNormalization(epsilon=1e-6,name=f'n2_{b}')(x);y=L.Dense(4*dim,name=f'd1_{b}')(y);y=L.Activation(lambda t:tf.nn.gelu(t,approximate=False))(y);y=L.Dense(dim,name=f'd2_{b}')(y);x=L.Add()([x,y])
  x=L.LayerNormalization(epsilon=1e-6,name='nf')(x)
  s=L.Concatenate()([x[:,0],L.GlobalAveragePooling1D()(x[:,1:])])
  m=K.Model(ent,s)
  T='Transformer/'
  m.get_layer('parche').set_weights([z['embedding/kernel'],z['embedding/bias']]);m.get_layer('tok').set_weights([z['cls'],pos])
  for b in range(capas):
    p=f'{T}encoderblock_{b}/';a=p+'MultiHeadDotProductAttention_1/'
    m.get_layer(f'n1_{b}').set_weights([z[p+'LayerNorm_0/scale'],z[p+'LayerNorm_0/bias']])
    m.get_layer(f'n2_{b}').set_weights([z[p+'LayerNorm_2/scale'],z[p+'LayerNorm_2/bias']])
    m.get_layer(f'at_{b}').set_weights([z[a+f'{q}/{w}'] for q in('query','key','value','out') for w in('kernel','bias')])
    m.get_layer(f'd1_{b}').set_weights([z[p+'MlpBlock_3/Dense_0/kernel'],z[p+'MlpBlock_3/Dense_0/bias']])
    m.get_layer(f'd2_{b}').set_weights([z[p+'MlpBlock_3/Dense_1/kernel'],z[p+'MlpBlock_3/Dense_1/bias']])
  m.get_layer('nf').set_weights([z[T+'encoder_norm/scale'],z[T+'encoder_norm/bias']])
  return m
