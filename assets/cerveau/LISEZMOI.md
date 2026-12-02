# Le cerveau 3D de « Mon cerveau »

`cerveau.bin` est une version allégée (47 000 triangles au lieu de 188 000, positions sur 16 bits)
du modèle « Full brain » de Benjamin Ménard, publié sur NIH 3D :
https://3d.nih.gov/entries/3DPX-000320 (cerveau d'une femme de 38 ans, extrait d'images IRM T1).

Licence du modèle d'origine et de cette version allégée : CC BY-NC-SA 4.0
(https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr) : usage non commercial, attribution,
partage dans les mêmes conditions. My memories est une appli personnelle, non commerciale.

Format : en-tête de 36 octets (« CRV1 », nombre de sommets, nombre de triangles, minimum x y z, étendue x y z
en float32), puis les positions en uint16 (x y z par sommet), puis les indices des triangles en uint16.
