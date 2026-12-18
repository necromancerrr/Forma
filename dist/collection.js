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
[1,"Jil Sander","Cable-Knit Sweater",1590,"Ivory","Knitwear","Merino wool","Relaxed","Sculpted cables alternate with narrow ribs across the body and sleeves. A close crew neck finishes the loose ivory knit."]
]
export const img=(id,side='f')=>window.embeddedImages?.[side+id+'.webp']||'assets/'+side+id+'.webp'
export const items=data.map(([id,brand,name,price,color,category,fabric,fit,description],i)=>({id,brand,name,price,color,category,fabric,fit,description,i,src:img(id)}))
