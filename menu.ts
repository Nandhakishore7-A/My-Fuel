export type Food={id:string,name:string,desc:string,price:number,veg:boolean,photo:string,color:number,available:boolean}
export const photos=['./biryani.webp','./manchurian.webp','./pulao.webp','./chicken.webp','./paneer.webp']
export const dishes:Food[]=[
['Chicken Dum Biryani','Slow-cooked chicken, saffron basmati rice, caramelised onions and fresh mint.',299,false,0],
['Veg Manchurian','Crisp vegetable bites tossed in a tangy chilli garlic sauce with spring onions.',179,true,1],
['Veg Pulao','Fragrant basmati rice with garden vegetables, cashews and whole spices.',199,true,2],
['Chicken 65','Crunchy chicken bites with curry leaves, green chillies and a squeeze of lime.',229,false,3],
['Paneer Butter Masala','Soft paneer in a smooth tomato and cashew gravy, finished with cream.',249,true,4]
].map(([name,desc,price,veg,i]:any)=>({id:'mf'+i,name,desc,price,veg,color:i,photo:photos[i],available:true}))
export const colors=[['#a92c11','#f66b29','#661509','#ffda84'],['#611031','#c63555','#400c20','#ffcedc'],['#174631','#6e953f','#0b2f21','#e9f7a0'],['#8c1323','#f33923','#500916','#ffca7a'],['#99500d','#fda931','#622506','#ffe89d']]
export const portions=['Regular','Large'], spices=['Mild','Medium','Hot'], extras=[{name:'Raita',price:25},{name:'Boiled egg',price:20},{name:'Extra salan',price:30}]
export type Line={id:string,qty:number,portion:number,spice:number,addons:number[],price:number}
export const cost=(d:Food,l:Line)=>d.price+(l.portion===1?80:0)+l.addons.reduce((s,x)=>s+extras[x].price,0)
export const options=(l:Line)=>[portions[l.portion],spices[l.spice],...l.addons.map(i=>extras[i].name)].join(' · ')
export const progress={pickup:['Received','Preparing','Ready','Collected','Declined'],table:['Requested','Confirmed','Seated','Declined']}

