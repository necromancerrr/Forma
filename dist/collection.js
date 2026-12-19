import {shoes} from './sneakers.js?v=7'
import {timepieces} from './watches.js?v=7'
const data = [
[0,"Saint Laurent","Leather Bomber Jacket",4850,"Black","Jackets","Lambskin leather","Relaxed","Supple black leather gathers at a ribbed waist. The broad collar and dropped shoulders give this flight jacket a rounded profile."],
[2,"Loro Piana","Suede Field Jacket",6250,"Tobacco","Jackets","Calf suede","Regular","A short field jacket in soft tobacco suede. Two square pockets sit low on the front, balancing the pointed collar."],
[5,"Prada","Double-Breasted Blazer",3690,"Charcoal","Tailoring","Virgin wool","Tailored","A charcoal blazer with a defined shoulder, high peak lapels and a six-button front. The fine wool has a subtle heathered finish."],
[6,"Acne Studios","Washed Denim Jacket",820,"Faded blue","Jackets","Cotton denim","Boxy","Stonewashed denim with pale seams and brushed silver hardware. A cropped hem gives the wide sleeves room to drape."],
[4,"Gucci","Leather Racing Jacket",5200,"Oxblood","Jackets","Calf leather","Regular","A stand collar and curved shoulder seams follow the lines of a vintage racing jacket. The oxblood leather catches the light with a soft gloss."],
[11,"Balenciaga","Heavyweight Hoodie",1190,"Ash","Sweatshirts","Cotton fleece","Oversized","Heavy fleece holds a sculptural hood and full sleeves. A washed finish brings out the folds at the cuffs and waist."],
[10,"Burberry","Belted Trench Coat",2890,"Stone","Coats","Cotton gabardine","Relaxed","A long gabardine trench with a storm shield and belted cuffs. Cinch the waist or leave the belt loose for a straight silhouette."],
[9,"Marni","Argyle Cardigan",1390,"Midnight","Knitwear","Brushed mohair blend","Relaxed","An oversized diamond motif runs across the chest and back. Brushed mohair softens the contrast between ivory and midnight blue."],
[7,"Bottega Veneta","Nylon Flight Jacket",3250,"Olive","Jackets","Nylon twill","Boxy","Olive twill with a slight sheen, framed by tonal ribbing. A zip pocket on the sleeve nods to the original flight silhouette."],
[3,"Dries Van Noten","Striped Poplin Shirt",710,"Sky blue","Shirts","Cotton poplin","Oversized","Fine blue stripes run down a crisp poplin shirt. A generous cut through the shoulders falls to a curved hem."],
[8,"The Row","Wool Peacoat",4690,"Espresso","Coats","Double-face wool","Relaxed","Chocolate brown wool, cut with broad lapels and a short double-breasted body. Deep welt pockets follow the curve of the hand."],
[1,"Jil Sander","Cable-Knit Sweater",1590,"Ivory","Knitwear","Merino wool","Relaxed","Sculpted cables alternate with narrow ribs across the body and sleeves. A close crew neck finishes the loose ivory knit."],

[12,"Ferragamo","Cropped Leather Jacket",4650,"Cherry red","Jackets","Glazed lambskin","Fitted","Glossy red leather catches the light along the lapels and cuffs. The waist curves in just above the cropped hem."],
[13,"Chanel","Tweed Jacket",7450,"Ivory","Jackets","Wool bouclé","Boxy","Narrow black trim traces the edges of this cropped jacket. Pearl buttons pick up the soft ivory tones in the textured weave."],
[14,"Saint Laurent","Draped Evening Dress",3890,"Black","Dresses","Silk jersey","Fitted","Soft folds sweep across a bare shoulder line. Black jersey follows the waist and falls in a long column to the floor."],
[15,"Miu Miu","Brushed Cardigan",1680,"Rose pink","Knitwear","Brushed cashmere","Regular","A brushed finish gives the rose cashmere a soft halo. Small gold buttons run down the center of the knit."],
[16,"Khaite","Satin Slip Dress",2350,"Champagne","Dresses","Silk satin","Bias cut","Fine straps hold a softly draped cowl neck. Bias-cut satin skims the hips and moves freely around the calf."],
[17,"The Row","Sculpted Wool Blazer",3980,"Chocolate","Tailoring","Wool twill","Tailored","Long lapels meet at a high, narrow waist. The chocolate wool flares slightly over the hips."],
[18,"Chloé","Silk Bow Blouse",1590,"Powder blue","Shirts","Silk crêpe","Relaxed","Long silk ties form a generous bow at the neck. The sleeves gather into slim cuffs that echo the soft folds of the bow."],
[19,"Prada","Fitted Denim Jacket",1890,"Dark indigo","Jackets","Cotton denim","Fitted","Tobacco stitching outlines the pockets and curved seams. Polished silver buttons stand out against deep indigo denim."],
[20,"Max Mara","Belted Wrap Coat",4190,"Camel","Coats","Wool and cashmere","Relaxed","A broad shawl collar folds into the wrap front. Tie the matching belt to gather the long camel coat at the waist."],
[21,"Acne Studios","Leather Biker Jacket",2390,"Black","Jackets","Calf leather","Cropped","A diagonal silver zip crosses the short leather body. Worn open, the front folds back into broad lapels."],
[22,"Loewe","Silk Wrap Dress",2690,"Sage","Dresses","Silk jersey","Adjustable","Sage jersey wraps across the body and gathers at one hip. A long skirt falls in gentle folds below the waist."],
[23,"Jil Sander","Roll-Neck Sweater",1490,"Butter yellow","Knitwear","Merino wool","Oversized","A deep folded collar sits above dropped shoulders. Chunky stitches give the pale yellow wool a rounded shape."],

[24,"Thom Browne","Striped Crew Socks",140,"Ivory","Socks","Ribbed cotton","Crew","Two navy rings circle the top of each ivory sock. A close vertical rib runs from cuff to toe."],
[25,"Marni","Argyle Socks",115,"Burgundy","Socks","Cotton blend","Crew","Pale pink diamonds cross a burgundy ground. A solid ribbed cuff frames the argyle pattern."],
[26,"Simone Rocha","Embroidered Dress Socks",165,"Black","Socks","Fine cotton knit","Crew","A small embroidered flower sits above the ankle. Cream heels and toes contrast with the fine black rib."],
[27,"Loro Piana","Fair Isle Socks",260,"Forest green","Socks","Merino wool","Crew","Bands of orange and cream wrap around the ankle. Flecks of lighter yarn give the green wool a heathered finish."],
[28,"Gucci","Crescent Hobo Bag",3290,"Burgundy","Bags","Supple calfskin","Shoulder","A wide strap flows into the curved body of the bag. Glossy burgundy leather settles into folds beneath the arm."],
[29,"Delvaux","Box Leather Handbag",5850,"Honey tan","Bags","Box calfskin","Top handle","A rolled handle arches over the structured tan body. A single gold clasp fastens the front flap."],
[30,"Bottega Veneta","Padded Woven Bag",4250,"Black","Bags","Woven lambskin","Top handle","Wide strips of black lambskin interlock across the body. Light padding rounds each square of the weave."],
[31,"The Row","Trapeze Tote",3790,"Ivory","Bags","Grained calfskin","Top handle","Two short handles frame a broad opening. Fine stitching follows the sloping sides of the ivory leather tote."],
[32,"Acne Studios","Ribbed Beanie",230,"Scarlet","Hats","Wool knit","Snug","Deep ribs meet at the crown of this scarlet wool cap. Fold the edge higher for a shorter profile."],
[33,"Celine","Baseball Cap",520,"Black","Hats","Cotton twill","Regular","A curved brim shades the face. Black twill keeps the seams of the paneled crown subtle."],
[34,"Loewe","Shearling Bucket Hat",990,"Tan","Hats","Shearling","Relaxed","Soft tan shearling gives the crown a rounded shape. The short brim flares gently away from the face."],
[35,"Prada","Denim Bucket Hat",695,"Indigo","Hats","Cotton denim","Regular","Deep blue denim holds a flat crown and a sloping brim. Rows of topstitching follow the edge."]
]
// Keep compact object URLs in the standalone catalog and share their decoded
// textures with the store, search drawer and WebGL renderer.
if(window.embeddedImages && typeof URL.createObjectURL==='function'){
 for(const [key,url] of Object.entries(window.embeddedImages)){
   const str=atob(url.slice(url.indexOf(',')+1))
   const bytes=new Uint8Array(str.length)
   for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
   window.embeddedImages[key]=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
 }
}
export const rooms=['Men','Women','Accessories','Sneakers','Watches']
export const img=(id,side='f')=>{if(id>=24&&id<=27)side='f';return window.embeddedImages?.[side+id+'.webp']||'assets/'+side+id+'.webp'}
const order=[24,29,32,25,30,35,26,31,34,27,33,28]
const trousers=[
 [36,'The Row','Pleated Wool Trouser',1490,'Charcoal','Trousers','Wool twill','Relaxed','Pressed pleats open below the waistband. A generous straight leg falls over the shoe.'],
 [37,'Acne Studios','Loose Five-Pocket Jean',580,'Mid blue','Jeans','Washed denim','Loose','A soft wash brings out the grain of the denim. A low break at the ankle gives these jeans a relaxed line.'],
 [38,'Loro Piana','Palazzo Trouser',1850,'Ivory','Trousers','Silk and wool','Wide','A deep front pleat adds movement to these high-waisted trousers. The long hem pools gently over a heel.'],
 [39,'Khaite','Leather Trouser',3400,'Espresso','Trousers','Nappa leather','Straight','Soft espresso leather follows the hip and falls straight from the knee. The lining is smooth silk.']
]
function models(set,start,category){
 return set.map(({brand,name,price,color,fabric,description},j)=>[start+j,brand,name,price,color,category,fabric,'Regular',description])
}
// Keep the original indices stable for bags and wishlists on returning devices.
const all=[...data.slice(0,24),...order.map(id=>data[id]),...trousers,...models(shoes,40,'Sneakers'),...models(timepieces,46,'Watches')]
export const items=all.map(([id,brand,name,price,color,category,fabric,fit,description],i)=>{
 const room=id<36?Math.floor(i/12):id<38?0:id<40?1:id<46?3:4
 const sizes=room===3?['36','37','38','39','40','41','42','43','44','45','46']:
  category==='Socks'?['35–38','39–42','43–46']:room>=2?['One size']:
  id>=36?(room===1?['24','26','28','30','32']:['28','30','32','34','36']):['XS','S','M','L','XL']
 return {id,brand,name,price,color,category,fabric,fit,description,i,src:img(id),room,sizes}
})
export const groups=rooms.map((_,r)=>{
 const list=items.filter(p=>p.room===r)
 if(r<2){list.splice(3,0,list.pop());list.splice(9,0,list.pop())}
 list.forEach((p,slot)=>p.slot=slot)
 return list
})
export const zipper=id=>[0,4,7,12,21].includes(id)
export const part=p=>p.id>=46?'Watch':p.id>=40?'Shoes':p.id>=36?'Bottom':p.id>=32?'Hat':p.id>=28?'Bag':p.id>=24?'Socks':'Top'

// Keep local scans out of the priced catalogue and shared look codes.
export const wardrobeItems=items.slice()
export function registerPiece(record){
 const type={top:[5,'Jackets',0],dress:[14,'Dresses',1],bottom:[37,'Trousers',0],bag:[29,'Bags',2]}[record.kind]
 if(!type)return
 const [id,category,room]=type,i=100+record.key
 wardrobeItems[i]={i,id,category,room,name:record.name,brand:'My piece',price:0,src:record.front,sizes:['Original'],record}
 return i
}
