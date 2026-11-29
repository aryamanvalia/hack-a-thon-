// ==ENGINE-START==  Food planner. Ported from the team's Python app (fridge_planner_app.py),
// keeping the same rules: the same recipes, the same matching, the same scoring.
// What is NOT ported: reading a fridge photo with AI, and the profile that learns
// from leftovers. Those stay in the Python app, which needs a server to run.
var FRIDGE_DATA = {"recipes":[{"name":"Tomato rice","cuisine":"Indian","food_type":"rice","ingredients":["rice","tomato","onion"],"steps":["Cook the rice and spread it out to cool.","Fry onion until soft, add tomato and cook to a paste.","Stir the rice through, season, and finish with coriander."]},{"name":"Lemon rice","cuisine":"Indian","food_type":"rice","ingredients":["rice","lemon"],"steps":["Cook the rice and cool it.","Temper mustard seeds and curry leaves in hot oil.","Add turmeric, pour over the rice, squeeze in the lemon and toss."]},{"name":"Vegetable pulao","cuisine":"Indian","food_type":"rice","ingredients":["rice","carrot","pea","onion"],"steps":["Fry onion with whole spices until golden.","Add carrot and pea, then the rinsed rice.","Add water, cover, and cook on low until done. Rest before opening."]},{"name":"Egg fried rice","cuisine":"Indian","food_type":"rice","ingredients":["rice","egg","onion"],"steps":["Use cold cooked rice.","Scramble the egg hard and set aside.","Fry onion, add rice, soy and the egg. Toss on high heat."]},{"name":"Curd rice","cuisine":"Indian","food_type":"rice","ingredients":["rice","curd"],"steps":["Mash warm rice lightly and let it cool.","Stir in curd and salt.","Temper mustard and curry leaves and pour over."]},{"name":"Chicken biryani","cuisine":"Indian","food_type":"rice","ingredients":["rice","chicken","onion","curd"],"steps":["Marinate chicken in curd and spices.","Fry onion until dark, cook the chicken in it.","Layer with part-cooked rice, cover tightly and steam on low."]},{"name":"Dal tadka","cuisine":"Indian","food_type":"dal","ingredients":["lentil","onion","tomato"],"steps":["Boil lentils with turmeric until soft.","Fry onion and tomato with cumin.","Add the lentils, loosen with water, simmer and finish with a tempering."]},{"name":"Dal palak","cuisine":"Indian","food_type":"dal","ingredients":["lentil","spinach"],"steps":["Boil lentils until soft.","Wilt chopped spinach in a little oil with garlic.","Combine, simmer and season."]},{"name":"Chana masala","cuisine":"Indian","food_type":"curry","ingredients":["chickpea","onion","tomato"],"steps":["Fry onion to golden, add tomato and cook it down.","Add spices, then the soaked and boiled chickpeas.","Simmer until thick. Finish with lemon."]},{"name":"Rajma","cuisine":"Indian","food_type":"curry","ingredients":["kidney bean","onion","tomato"],"steps":["Boil the soaked beans until soft.","Cook onion and tomato to a thick base with spices.","Add the beans and some cooking water, simmer until creamy."]},{"name":"Aloo gobi","cuisine":"Indian","food_type":"curry","ingredients":["potato","cauliflower"],"steps":["Fry cubed potato until the edges colour.","Add cauliflower florets and spices.","Cover and cook on low, stirring now and then, until both are tender."]},{"name":"Palak paneer","cuisine":"Indian","food_type":"curry","ingredients":["spinach","paneer"],"steps":["Blanch the spinach, then blend it.","Fry a little onion and spice, add the spinach puree.","Add paneer cubes and warm through. Do not boil hard."]},{"name":"Paneer butter masala","cuisine":"Indian","food_type":"curry","ingredients":["paneer","tomato","butter"],"steps":["Cook tomato down to a smooth base.","Add butter and spices and simmer.","Fold in paneer and finish with cream if you have it."]},{"name":"Chicken curry","cuisine":"Indian","food_type":"curry","ingredients":["chicken","onion","tomato"],"steps":["Brown the chicken and set aside.","Cook onion to golden, add tomato and spices.","Return the chicken, add water and simmer until cooked through."]},{"name":"Egg curry","cuisine":"Indian","food_type":"curry","ingredients":["egg","onion","tomato"],"steps":["Hard boil the eggs and halve them.","Make an onion-tomato base with spices.","Slide in the eggs, simmer a few minutes and serve."]},{"name":"Mixed vegetable curry","cuisine":"Indian","food_type":"curry","ingredients":["potato","carrot","pea"],"steps":["Fry the harder vegetables first.","Add spices and a splash of water.","Cover and cook until everything is tender."]},{"name":"Aloo matar","cuisine":"Indian","food_type":"curry","ingredients":["potato","pea","tomato"],"steps":["Fry potato cubes until lightly golden.","Add tomato and spices and cook to a thick base.","Add peas and water, simmer until the potato is soft."]},{"name":"Bhindi masala","cuisine":"Indian","food_type":"curry","ingredients":["okra","onion"],"steps":["Dry the okra well, then fry it until it stops being sticky.","Fry onion separately until soft.","Combine, season and cook uncovered."]},{"name":"Baingan bharta","cuisine":"Indian","food_type":"curry","ingredients":["eggplant","onion","tomato"],"steps":["Char the eggplant until the skin blisters, then peel and mash.","Fry onion and tomato with spices.","Stir the mashed eggplant through and cook until dry."]},{"name":"Aloo paratha","cuisine":"Indian","food_type":"bread","ingredients":["flour","potato"],"steps":["Make a soft dough and rest it.","Mash boiled potato with salt and spices.","Stuff, roll gently and cook on a hot tawa with a little oil."]},{"name":"Gobi paratha","cuisine":"Indian","food_type":"bread","ingredients":["flour","cauliflower"],"steps":["Grate the cauliflower and squeeze out the water.","Season it and stuff into rested dough.","Roll carefully and cook on a hot tawa."]},{"name":"Vegetable sandwich","cuisine":"Indian","food_type":"sandwich","ingredients":["bread","tomato","cucumber"],"steps":["Slice the vegetables thin.","Layer with salt, pepper and chutney if you have it.","Press and toast, or eat as it is."]},{"name":"Cheese toast","cuisine":"Indian","food_type":"sandwich","ingredients":["bread","cheese"],"steps":["Grate the cheese over the bread.","Add pepper and chilli flakes.","Toast until it bubbles and browns at the edges."]},{"name":"Masala omelette","cuisine":"Indian","food_type":"egg","ingredients":["egg","onion","tomato"],"steps":["Beat the eggs with salt.","Stir in finely chopped onion, tomato and chilli.","Cook on medium in a little oil, fold and serve."]},{"name":"Scrambled eggs on toast","cuisine":"Indian","food_type":"egg","ingredients":["egg","bread"],"steps":["Beat the eggs with a pinch of salt.","Cook low and slow, stirring, until just set.","Pile onto toast."]},{"name":"Poha","cuisine":"Indian","food_type":"breakfast","ingredients":["flattened rice","onion","potato"],"steps":["Rinse the flattened rice and drain it well.","Fry onion and potato with mustard and turmeric.","Fold the poha through, cover for two minutes, finish with lemon."]},{"name":"Upma","cuisine":"Indian","food_type":"breakfast","ingredients":["semolina","onion"],"steps":["Dry roast the semolina until it smells nutty.","Temper mustard and curry leaves, fry the onion.","Add water, bring to a boil, stir in the semolina and cover."]},{"name":"Oats porridge","cuisine":"Continental","food_type":"breakfast","ingredients":["oat","milk"],"steps":["Simmer oats in milk, stirring.","Sweeten to taste.","Top with fruit or nuts if you have them."]},{"name":"Banana pancakes","cuisine":"Continental","food_type":"breakfast","ingredients":["banana","egg","flour"],"steps":["Mash the banana and beat in the egg.","Fold in flour to a thick batter.","Cook small rounds on a low pan until bubbles set."]},{"name":"Fruit and curd bowl","cuisine":"Indian","food_type":"breakfast","ingredients":["banana","apple","curd"],"steps":["Chop the fruit.","Spoon curd over.","Add honey or nuts if you have them."]},{"name":"Vegetable noodles","cuisine":"East Asian","food_type":"noodles","ingredients":["noodle","cabbage","carrot"],"steps":["Boil the noodles until just done and rinse cold.","Stir-fry the shredded vegetables on high heat.","Add the noodles with soy and vinegar and toss fast."]},{"name":"Egg hakka noodles","cuisine":"East Asian","food_type":"noodles","ingredients":["noodle","egg","onion"],"steps":["Boil and cool the noodles.","Scramble the egg and set aside.","Stir-fry onion, add noodles, soy and the egg. Toss hard on high."]},{"name":"Tomato garlic pasta","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","tomato","garlic"],"steps":["Boil the pasta in well salted water.","Soften sliced garlic in oil, add chopped tomato and cook down.","Toss the pasta through with a spoon of its water."]},{"name":"Creamy spinach pasta","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","spinach","milk"],"steps":["Boil the pasta.","Wilt spinach with garlic, add milk and reduce.","Toss the pasta in, season well with pepper."]},{"name":"Tomato soup","cuisine":"Continental","food_type":"soup","ingredients":["tomato","onion"],"steps":["Cook onion until soft, add tomato.","Simmer until collapsed, then blend.","Season, and add a little milk or cream if you have it."]},{"name":"Lentil soup","cuisine":"Middle Eastern","food_type":"soup","ingredients":["lentil","carrot","onion"],"steps":["Fry onion and carrot.","Add lentils and water and simmer until soft.","Blend part of it for body, season with cumin and lemon."]},{"name":"Mixed vegetable soup","cuisine":"Continental","food_type":"soup","ingredients":["carrot","cabbage","pea"],"steps":["Chop everything small.","Simmer in stock or water until tender.","Season well and finish with pepper."]},{"name":"Cucumber salad","cuisine":"Indian","food_type":"salad","ingredients":["cucumber","tomato","onion"],"steps":["Dice everything small and even.","Salt it just before serving so it stays crisp.","Finish with lemon and coriander."]},{"name":"Chickpea salad","cuisine":"Middle Eastern","food_type":"salad","ingredients":["chickpea","cucumber","tomato"],"steps":["Drain the boiled chickpeas.","Toss with chopped cucumber and tomato.","Dress with lemon, oil and plenty of salt and pepper."]},{"name":"Vegetable stir-fry","cuisine":"East Asian","food_type":"stir_fry","ingredients":["cabbage","carrot","capsicum"],"steps":["Cut everything the same size.","Get the pan very hot before anything goes in.","Toss fast with soy, keep the vegetables crunchy."]},{"name":"Chilli paneer","cuisine":"East Asian","food_type":"stir_fry","ingredients":["paneer","capsicum","onion"],"steps":["Fry paneer cubes until golden and set aside.","Stir-fry onion and capsicum on high heat.","Add soy, vinegar and chilli, return the paneer and toss."]},{"name":"Jeera rice","cuisine":"Indian","food_type":"rice","ingredients":["rice"],"steps":["Rinse the rice and drain.","Temper cumin in ghee or oil until it crackles.","Add rice and water, cover, cook low, then fluff."]},{"name":"Khichdi","cuisine":"Indian","food_type":"rice","ingredients":["rice","lentil"],"steps":["Rinse rice and lentils together.","Cook with turmeric and plenty of water until soft and loose.","Finish with a cumin tempering and ghee."]},{"name":"Curd rice with pomegranate","cuisine":"Indian","food_type":"rice","ingredients":["rice","curd","cucumber"],"steps":["Mash cooked rice and cool it.","Fold in curd, grated cucumber and salt.","Temper mustard and curry leaves over the top."]},{"name":"Prawn pulao","cuisine":"Indian","food_type":"rice","ingredients":["rice","prawn","onion"],"steps":["Fry onion until golden.","Add prawns and spices, cook just until they turn opaque.","Add rice and water, cover and cook low."]},{"name":"Mutton curry","cuisine":"Indian","food_type":"curry","ingredients":["mutton","onion","tomato"],"steps":["Brown the mutton in batches.","Cook onion dark, add tomato and spices.","Return the meat, add water, cook low and long until it falls apart."]},{"name":"Fish curry","cuisine":"Indian","food_type":"curry","ingredients":["fish","tomato","onion"],"steps":["Make an onion and tomato base with spices.","Add water and bring to a gentle simmer.","Slide the fish in and cook only until it flakes."]},{"name":"Matar paneer","cuisine":"Indian","food_type":"curry","ingredients":["paneer","pea","tomato"],"steps":["Cook tomato down with onion and spices.","Add peas and a little water.","Fold in paneer at the end so it stays soft."]},{"name":"Kadhi","cuisine":"Indian","food_type":"curry","ingredients":["curd","flour"],"steps":["Whisk curd with gram or plain flour and water until smooth.","Simmer gently, stirring, until it thickens.","Finish with a chilli and cumin tempering."]},{"name":"Dal makhani","cuisine":"Indian","food_type":"dal","ingredients":["lentil","butter","tomato"],"steps":["Boil the lentils very soft.","Cook tomato down with spices and butter.","Combine and simmer long and low, stirring often."]},{"name":"Sambar","cuisine":"Indian","food_type":"dal","ingredients":["lentil","carrot","tomato"],"steps":["Boil lentils soft and mash them.","Cook the vegetables with tamarind or lemon and sambar spice.","Combine, simmer, finish with a tempering."]},{"name":"Methi thepla","cuisine":"Indian","food_type":"bread","ingredients":["flour","curd"],"steps":["Mix flour with curd, salt and spices into a soft dough.","Rest it, then roll thin.","Cook on a hot tawa with a little oil until spotted."]},{"name":"Besan chilla","cuisine":"Indian","food_type":"breakfast","ingredients":["flour","onion","tomato"],"steps":["Make a pouring batter with flour, water and salt.","Stir in chopped onion, tomato and chilli.","Cook like a thin pancake on a medium pan."]},{"name":"Sooji toast","cuisine":"Indian","food_type":"breakfast","ingredients":["semolina","curd","bread"],"steps":["Mix semolina and curd into a thick spread, season it.","Spread it on one side of the bread.","Cook spread-side down on a pan until golden."]},{"name":"Masala bread upma","cuisine":"Indian","food_type":"breakfast","ingredients":["bread","onion","tomato"],"steps":["Cube stale bread.","Fry onion and tomato with mustard and turmeric.","Toss the bread through until coated and hot."]},{"name":"Veg frankie","cuisine":"Indian","food_type":"wrap","ingredients":["flour","potato","onion"],"steps":["Make a soft dough and roll thin rotis.","Mash spiced potato and fill.","Roll with onion and chutney, press on the pan to seal."]},{"name":"Paneer bhurji","cuisine":"Indian","food_type":"curry","ingredients":["paneer","onion","tomato"],"steps":["Crumble the paneer.","Fry onion and tomato with spices until dry.","Stir the paneer through and cook two minutes only."]},{"name":"Egg bhurji","cuisine":"Indian","food_type":"egg","ingredients":["egg","onion","tomato"],"steps":["Fry onion and tomato with chilli and turmeric.","Pour in beaten egg.","Scramble on medium until just set."]},{"name":"Vegetable cutlet","cuisine":"Indian","food_type":"snack","ingredients":["potato","carrot","pea"],"steps":["Boil and mash the vegetables together.","Season hard and shape into patties.","Shallow fry until crisp on both sides."]},{"name":"Corn chaat","cuisine":"Indian","food_type":"salad","ingredients":["corn","onion","tomato"],"steps":["Boil or steam the corn.","Toss with chopped onion, tomato and chilli.","Finish with lemon and chaat masala."]},{"name":"Sprout salad","cuisine":"Indian","food_type":"salad","ingredients":["bean sprout","onion","tomato"],"steps":["Steam the sprouts briefly so they stay crunchy.","Toss with onion, tomato and chilli.","Dress with lemon and salt."]},{"name":"Pasta aglio e olio","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","garlic"],"steps":["Boil the pasta.","Soften sliced garlic in plenty of oil with chilli.","Toss with pasta and a ladle of pasta water until glossy."]},{"name":"Pasta arrabbiata","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","tomato","garlic"],"steps":["Cook garlic and chilli in oil.","Add tomato and simmer until thick.","Toss the pasta through and finish with parsley."]},{"name":"Mushroom pasta","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","mushroom","cream"],"steps":["Brown the mushrooms hard without crowding them.","Add garlic, then cream, and reduce.","Toss the pasta through with pepper."]},{"name":"Pasta primavera","cuisine":"Italian","food_type":"pasta","ingredients":["pasta","zucchini","pea"],"steps":["Boil the pasta.","Sauté zucchini and peas in oil with garlic.","Toss together with lemon and pepper."]},{"name":"Baked pasta with cheese","cuisine":"Italian","food_type":"bake","ingredients":["pasta","cheese","tomato"],"steps":["Half cook the pasta.","Mix with tomato sauce, layer with cheese.","Bake until the top is browned and bubbling."]},{"name":"Margherita toast","cuisine":"Italian","food_type":"sandwich","ingredients":["bread","tomato","cheese"],"steps":["Slice tomato thin and salt it.","Lay on bread with cheese.","Grill or pan-toast until melted, finish with basil."]},{"name":"Tomato bruschetta","cuisine":"Italian","food_type":"snack","ingredients":["bread","tomato","garlic"],"steps":["Toast thick slices of bread.","Rub with a cut garlic clove.","Top with chopped salted tomato and oil."]},{"name":"Minestrone","cuisine":"Italian","food_type":"soup","ingredients":["carrot","tomato","pasta"],"steps":["Fry carrot and onion until soft.","Add tomato, water and any beans you have.","Add small pasta near the end and cook until just done."]},{"name":"Zucchini frittata","cuisine":"Italian","food_type":"egg","ingredients":["egg","zucchini","cheese"],"steps":["Sauté sliced zucchini until soft.","Pour over beaten egg with cheese.","Cook low, then finish under a grill or covered."]},{"name":"Caprese salad","cuisine":"Italian","food_type":"salad","ingredients":["tomato","cheese"],"steps":["Slice tomato and cheese the same thickness.","Layer them.","Dress with oil, salt and basil."]},{"name":"Fried rice with vegetables","cuisine":"East Asian","food_type":"rice","ingredients":["rice","carrot","pea"],"steps":["Use cold rice.","Stir-fry the vegetables on high heat.","Add rice and soy, toss hard, finish with spring onion."]},{"name":"Chicken fried rice","cuisine":"East Asian","food_type":"rice","ingredients":["rice","chicken","egg"],"steps":["Cook the chicken in small pieces and set aside.","Scramble the egg, then fry the cold rice.","Return everything with soy and toss on high."]},{"name":"Garlic noodles","cuisine":"East Asian","food_type":"noodles","ingredients":["noodle","garlic"],"steps":["Boil and drain the noodles.","Soften a lot of sliced garlic in oil.","Toss the noodles through with soy and pepper."]},{"name":"Chow mein","cuisine":"East Asian","food_type":"noodles","ingredients":["noodle","cabbage","capsicum"],"steps":["Boil the noodles and cool them.","Stir-fry shredded vegetables very hot.","Add noodles, soy and vinegar, toss fast."]},{"name":"Tofu stir-fry","cuisine":"East Asian","food_type":"stir_fry","ingredients":["tofu","capsicum","onion"],"steps":["Press and cube the tofu, fry until golden.","Stir-fry the vegetables separately.","Combine with soy and chilli, toss and serve."]},{"name":"Chilli chicken","cuisine":"East Asian","food_type":"stir_fry","ingredients":["chicken","capsicum","onion"],"steps":["Fry the chicken until browned.","Stir-fry onion and capsicum hard.","Add soy, vinegar and chilli, return the chicken and coat."]},{"name":"Egg drop soup","cuisine":"East Asian","food_type":"soup","ingredients":["egg","corn"],"steps":["Bring stock or water to a simmer with corn.","Thicken slightly with cornflour.","Pour beaten egg in a thin stream while stirring."]},{"name":"Prawn stir-fry","cuisine":"East Asian","food_type":"stir_fry","ingredients":["prawn","capsicum","onion"],"steps":["Pat the prawns dry.","Sear fast on high heat and remove.","Stir-fry the vegetables, return the prawns with soy and toss."]},{"name":"Vegetable spring rolls","cuisine":"East Asian","food_type":"snack","ingredients":["cabbage","carrot","flour"],"steps":["Stir-fry shredded vegetables and cool them.","Roll in thin flour wrappers, sealing with paste.","Shallow or deep fry until crisp."]},{"name":"Thai-style coconut curry","cuisine":"East Asian","food_type":"curry","ingredients":["coconut milk","capsicum","carrot"],"steps":["Fry curry paste or chilli and ginger in oil.","Add coconut milk and simmer.","Add vegetables and cook until just tender."]},{"name":"Bean quesadilla","cuisine":"Mexican","food_type":"wrap","ingredients":["tortilla","kidney bean","cheese"],"steps":["Mash the beans with cumin and salt.","Spread on a tortilla with cheese and fold.","Dry-fry both sides until crisp and melted."]},{"name":"Vegetable fajita wrap","cuisine":"Mexican","food_type":"wrap","ingredients":["tortilla","capsicum","onion"],"steps":["Slice peppers and onion thick.","Char them hard in a dry pan with cumin and chilli.","Pile into warm tortillas with lemon."]},{"name":"Rice and beans bowl","cuisine":"Mexican","food_type":"bowl","ingredients":["rice","kidney bean","tomato"],"steps":["Cook the rice.","Simmer beans with tomato, cumin and chilli until thick.","Serve over the rice with raw onion and lemon."]},{"name":"Mexican corn salad","cuisine":"Mexican","food_type":"salad","ingredients":["corn","onion","cheese"],"steps":["Char the corn in a dry pan.","Toss with chopped onion and chilli.","Finish with crumbled cheese and lemon."]},{"name":"Black bean soup","cuisine":"Mexican","food_type":"soup","ingredients":["kidney bean","onion","tomato"],"steps":["Fry onion with cumin.","Add beans, tomato and water and simmer.","Blend part of it and season with lemon."]},{"name":"Huevos rancheros","cuisine":"Mexican","food_type":"egg","ingredients":["egg","tortilla","tomato"],"steps":["Make a quick spicy tomato sauce.","Fry the eggs.","Serve on warm tortillas with the sauce spooned over."]},{"name":"Falafel-style chickpea patties","cuisine":"Middle Eastern","food_type":"snack","ingredients":["chickpea","onion","flour"],"steps":["Blitz soaked chickpeas with onion, herbs and spice.","Bind with a little flour and rest.","Shallow fry until deep golden."]},{"name":"Hummus bowl","cuisine":"Middle Eastern","food_type":"bowl","ingredients":["chickpea","lemon","cucumber"],"steps":["Blend boiled chickpeas with lemon, oil and garlic until smooth.","Loosen with cold water.","Top with cucumber, oil and paprika."]},{"name":"Shakshuka","cuisine":"Middle Eastern","food_type":"egg","ingredients":["egg","tomato","capsicum"],"steps":["Cook onion, capsicum and tomato to a thick sauce.","Make wells and crack the eggs in.","Cover and cook until the whites set."]},{"name":"Tabbouleh-style salad","cuisine":"Middle Eastern","food_type":"salad","ingredients":["cucumber","tomato","lemon"],"steps":["Chop everything very fine.","Add plenty of parsley and mint if you have them.","Dress with lemon and oil, salt at the last minute."]},{"name":"Lentil and rice mujadara","cuisine":"Middle Eastern","food_type":"rice","ingredients":["rice","lentil","onion"],"steps":["Fry a lot of onion until dark and crisp, set some aside.","Cook rice and lentils together with cumin.","Top with the crisp onion."]},{"name":"Spiced carrot soup","cuisine":"Middle Eastern","food_type":"soup","ingredients":["carrot","onion","lemon"],"steps":["Soften onion, add carrot and cumin.","Add water and simmer until very soft.","Blend and finish with lemon."]},{"name":"Grilled cheese sandwich","cuisine":"Continental","food_type":"sandwich","ingredients":["bread","cheese","butter"],"steps":["Butter the outside of the bread.","Fill with cheese.","Cook low and slow so it melts before it burns."]},{"name":"Egg salad sandwich","cuisine":"Continental","food_type":"sandwich","ingredients":["bread","egg","cucumber"],"steps":["Hard boil and chop the eggs.","Mix with curd or mayonnaise, salt and pepper.","Fill with sliced cucumber for crunch."]},{"name":"Potato and onion hash","cuisine":"Continental","food_type":"breakfast","ingredients":["potato","onion","egg"],"steps":["Parboil and cube the potato.","Fry hard with onion until the edges crisp.","Make a well and fry the egg in it."]},{"name":"French toast","cuisine":"Continental","food_type":"breakfast","ingredients":["bread","egg","milk"],"steps":["Beat egg with milk and a little sugar.","Soak the bread both sides.","Cook on medium butter until golden."]},{"name":"Baked potato with cheese","cuisine":"Continental","food_type":"bake","ingredients":["potato","cheese"],"steps":["Bake or microwave the potato until soft through.","Split and fluff the inside.","Fill with cheese and pepper and melt it."]},{"name":"Creamy mushroom soup","cuisine":"Continental","food_type":"soup","ingredients":["mushroom","onion","milk"],"steps":["Brown the mushrooms hard.","Soften onion, add the mushrooms and water.","Blend, add milk and reheat without boiling."]},{"name":"Garden salad","cuisine":"Continental","food_type":"salad","ingredients":["lettuce","cucumber","tomato"],"steps":["Tear the leaves, do not cut them.","Add cucumber and tomato.","Dress only at the table with oil, vinegar and salt."]},{"name":"Vegetable omelette","cuisine":"Continental","food_type":"egg","ingredients":["egg","capsicum","cheese"],"steps":["Beat the eggs well.","Cook diced capsicum first, pour the egg over.","Add cheese, fold as it sets."]},{"name":"Pea and potato bake","cuisine":"Continental","food_type":"bake","ingredients":["potato","pea","cheese"],"steps":["Slice the potato thin and part-boil it.","Layer with peas and cheese.","Bake until the top browns and a knife goes through easily."]},{"name":"Chicken salad bowl","cuisine":"Continental","food_type":"bowl","ingredients":["chicken","lettuce","cucumber"],"steps":["Season and pan-cook the chicken, then rest and slice it.","Build a base of leaves and cucumber.","Dress with lemon, oil, salt and pepper."]},{"name":"Oat banana bake","cuisine":"Continental","food_type":"bake","ingredients":["oat","banana","milk"],"steps":["Mash banana into oats and milk.","Pour into a dish.","Bake until set and golden on top."]},{"name":"Tuna-style chickpea sandwich","cuisine":"Continental","food_type":"sandwich","ingredients":["chickpea","bread","onion"],"steps":["Mash the chickpeas roughly.","Mix with chopped onion, lemon and curd or mayonnaise.","Fill the bread and press."]}],"synonyms":{"yogurt":"curd","yoghurt":"curd","dahi":"curd","aubergine":"eggplant","brinjal":"eggplant","baingan":"eggplant","bell pepper":"capsicum","green pepper":"capsicum","red pepper":"capsicum","chana":"chickpea","kabuli chana":"chickpea","garbanzo":"chickpea","garbanzo bean":"chickpea","dal":"lentil","daal":"lentil","dhal":"lentil","moong dal":"lentil","masoor dal":"lentil","toor dal":"lentil","red lentil":"lentil","atta":"flour","wheat flour":"flour","maida":"flour","all purpose flour":"flour","plain flour":"flour","rava":"semolina","sooji":"semolina","suji":"semolina","poha":"flattened rice","spaghetti":"pasta","penne":"pasta","macaroni":"pasta","fusilli":"pasta","bhindi":"okra","lady finger":"okra","ladyfinger":"okra","gobi":"cauliflower","phool gobi":"cauliflower","patta gobi":"cabbage","aloo":"potato","matar":"pea","green pea":"pea","palak":"spinach","rajma":"kidney bean","red kidney bean":"kidney bean","cottage cheese":"paneer","chawal":"rice","pav":"bread","maggi":"noodle","instant noodle":"noodle","ramen":"noodle","pyaz":"onion","pyaaz":"onion","kanda":"onion","tamatar":"tomato","kheera":"cucumber","kela":"banana","seb":"apple","anda":"egg","doodh":"milk","makhan":"butter","lehsun":"garlic","lahsun":"garlic","gajar":"carrot","nimbu":"lemon","lime":"lemon","mozzarella":"cheese","cheddar":"cheese","parmesan":"cheese","feta":"cheese","courgette":"zucchini","scallion":"spring onion","spring onions":"spring onion","soya":"tofu","bean curd":"tofu","shimla mirch":"capsicum","sweet corn":"corn","makai":"corn","makki":"corn","bhutta":"corn","wrap":"tortilla","mushroom":"mushroom","ladies finger":"okra","methi":"fenugreek","kaddu":"pumpkin","shimla":"capsicum","oats":"oat","curd rice":"curd","malai":"cream","cream cheese":"cheese","salad leaves":"lettuce","salad leaf":"lettuce","iceberg":"lettuce","prawns":"prawn"},"staples":["baking powder","basil","bay leaf","black pepper","cardamom","chaat masala","chili powder","chilli","chilli powder","cinnamon","clove","coriander","coriander powder","cornflour","cumin","cumin seed","curry leaf","garam masala","garlic","ghee","ginger","green chilli","herb","honey","masala","mint","mustard","mustard seed","oil","oregano","paprika","parsley","pepper","salt","sesame","soy sauce","soya sauce","spice","stock","sugar","tamarind","turmeric","vinegar","water"],"base":{"recipes":[{"name":"Tomato rice","food_type":"rice","ingredients":["rice","tomato","onion"]},{"name":"Lemon rice","food_type":"rice","ingredients":["rice","lemon"]},{"name":"Vegetable pulao","food_type":"rice","ingredients":["rice","carrot","pea","onion"]},{"name":"Egg fried rice","food_type":"rice","ingredients":["rice","egg","onion"]},{"name":"Curd rice","food_type":"rice","ingredients":["rice","curd"]},{"name":"Chicken biryani","food_type":"rice","ingredients":["rice","chicken","onion","curd"]},{"name":"Dal tadka","food_type":"dal","ingredients":["lentil","onion","tomato"]},{"name":"Dal palak","food_type":"dal","ingredients":["lentil","spinach"]},{"name":"Chana masala","food_type":"curry","ingredients":["chickpea","onion","tomato"]},{"name":"Rajma","food_type":"curry","ingredients":["kidney bean","onion","tomato"]},{"name":"Aloo gobi","food_type":"curry","ingredients":["potato","cauliflower"]},{"name":"Palak paneer","food_type":"curry","ingredients":["spinach","paneer"]},{"name":"Paneer butter masala","food_type":"curry","ingredients":["paneer","tomato","butter"]},{"name":"Chicken curry","food_type":"curry","ingredients":["chicken","onion","tomato"]},{"name":"Egg curry","food_type":"curry","ingredients":["egg","onion","tomato"]},{"name":"Mixed vegetable curry","food_type":"curry","ingredients":["potato","carrot","pea"]},{"name":"Aloo matar","food_type":"curry","ingredients":["potato","pea","tomato"]},{"name":"Bhindi masala","food_type":"curry","ingredients":["okra","onion"]},{"name":"Baingan bharta","food_type":"curry","ingredients":["eggplant","onion","tomato"]},{"name":"Aloo paratha","food_type":"bread","ingredients":["flour","potato"]},{"name":"Gobi paratha","food_type":"bread","ingredients":["flour","cauliflower"]},{"name":"Vegetable sandwich","food_type":"sandwich","ingredients":["bread","tomato","cucumber"]},{"name":"Cheese toast","food_type":"sandwich","ingredients":["bread","cheese"]},{"name":"Masala omelette","food_type":"egg","ingredients":["egg","onion","tomato"]},{"name":"Scrambled eggs on toast","food_type":"egg","ingredients":["egg","bread"]},{"name":"Poha","food_type":"breakfast","ingredients":["flattened rice","onion","potato"]},{"name":"Upma","food_type":"breakfast","ingredients":["semolina","onion"]},{"name":"Oats porridge","food_type":"breakfast","ingredients":["oat","milk"]},{"name":"Banana pancakes","food_type":"breakfast","ingredients":["banana","egg","flour"]},{"name":"Fruit and curd bowl","food_type":"breakfast","ingredients":["banana","apple","curd"]},{"name":"Vegetable noodles","food_type":"noodles","ingredients":["noodle","cabbage","carrot"]},{"name":"Egg hakka noodles","food_type":"noodles","ingredients":["noodle","egg","onion"]},{"name":"Tomato garlic pasta","food_type":"pasta","ingredients":["pasta","tomato","garlic"]},{"name":"Creamy spinach pasta","food_type":"pasta","ingredients":["pasta","spinach","milk"]},{"name":"Tomato soup","food_type":"soup","ingredients":["tomato","onion"]},{"name":"Lentil soup","food_type":"soup","ingredients":["lentil","carrot","onion"]},{"name":"Mixed vegetable soup","food_type":"soup","ingredients":["carrot","cabbage","pea"]},{"name":"Cucumber salad","food_type":"salad","ingredients":["cucumber","tomato","onion"]},{"name":"Chickpea salad","food_type":"salad","ingredients":["chickpea","cucumber","tomato"]},{"name":"Vegetable stir-fry","food_type":"stir_fry","ingredients":["cabbage","carrot","capsicum"]},{"name":"Chilli paneer","food_type":"stir_fry","ingredients":["paneer","capsicum","onion"]}],"staples":["black pepper","chili powder","chilli powder","cumin","garam masala","masala","oil","pepper","salt","spice","sugar","turmeric","water"]}};
var RECIPES = FRIDGE_DATA.recipes, SYNONYMS = FRIDGE_DATA.synonyms;
var STAPLES = {}; FRIDGE_DATA.staples.forEach(function(s){ STAPLES[s] = 1; });
// the first 41 recipes and the shorter staple list are the ones the Python app has.
// The tests plan with these so the port can still be checked against it.
var BASE = {recipes:FRIDGE_DATA.base.recipes, staples:(function(){ var o = {};
  FRIDGE_DATA.base.staples.forEach(function(s){ o[s] = 1; }); return o; })()};
var CUISINES = (function(){ var seen = {}, out = [];
  RECIPES.forEach(function(r){ if(r.cuisine && !seen[r.cuisine]){ seen[r.cuisine] = 1; out.push(r.cuisine); } });
  return out.sort(); })();

var FSRC = {
  un: {short:"UN", body:"United Nations",
    title:"Sustainable Development Goal 12, target 12.3: halve food waste per person by 2030",
    url:"https://sdgs.un.org/goals/goal12"}
};

var APPETITE_SCALE = {small:0.8, average:1.0, large:1.2};
var MEAL_SLOTS = {1:["dinner"], 2:["lunch", "dinner"], 3:["breakfast", "lunch", "dinner"]};
var BREAKFAST_TYPES = {breakfast:1, egg:1, sandwich:1};
var MEAT_FISH = ["chicken","mutton","lamb","beef","pork","bacon","ham","sausage","fish","prawn","shrimp","tuna"];
var FISH = ["fish","prawn","shrimp","tuna"];
var EGG = ["egg"];
var DAIRY = ["milk","curd","paneer","cheese","butter","ghee","cream"];
var CUSTOM_DIET_GROUPS = {
  chicken:["chicken"], mutton:["mutton","lamb"], beef:["beef"],
  pork:["pork","bacon","ham","sausage"], fish:FISH, egg:EGG, dairy:DAIRY,
  "onion-garlic":["onion","garlic"]
};
// words in a DISH NAME that give away a banned ingredient the recipe forgot to list
var DISH_WORDS = {
  egg:["egg","omelette","omelet","anda","frittata","shakshuka"],
  chicken:["chicken","murgh"], mutton:["mutton","keema","gosht"], lamb:["lamb","keema"],
  fish:["fish","machli","machhi","seafood"], prawn:["prawn","jhinga"]
};

// ---------- names ----------
function singular(w){
  if(w.length <= 3 || /(ss|us)$/.test(w)) return w;
  if(/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + "y";
  if(/oes$/.test(w)) return w.slice(0, -2);
  if(/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
  if(/s$/.test(w)) return w.slice(0, -1);
  return w;
}
function cleanName(text){
  var t = String(text || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ");
  var words = t.split(/\s+/).filter(Boolean).map(singular);
  while(words.length && words[0] === "of") words.shift();
  return words.join(" ");
}
function canonical(name){
  var c = cleanName(name);
  return Object.prototype.hasOwnProperty.call(SYNONYMS, c) ? SYNONYMS[c] : c;
}

// ---------- reading a typed list ----------
var UNIT = "kgs?|kilos?|kilograms?|g|gms?|grams?|mg|lbs?|oz|l|ltrs?|litres?|liters?|ml|" +
  "cups?|tbsp|tsp|tablespoons?|teaspoons?|pcs?|pieces?|packs?|packets?|" +
  "bunch(?:es)?|dozen|cans?|tins?|bottles?|loaf|loaves|slices?|heads?|cloves?|" +
  "bags?|box(?:es)?|bowls?|handfuls?";
var SPLIT = /[,\n;\u2022]+|\s+(?:and|&)\s+/i;
var LIST_MARKER = /^\s*(?:[-*\u2022]+|\d+[.)])\s+/;
var LEADING_NUMBER = new RegExp("^(\\d+(?:[.,]\\d+)?(?:\\s*/\\s*\\d+)?\\s*(?:(?:" + UNIT + ")\\b)?)\\s*(?:x\\s+|x(?=[a-z]))?(?:of\\s+)?(.+)$", "i");
var LEADING_WORD = new RegExp("^((?:a few|a dozen|half an?|half|one|two|three|four|five|six|seven|eight|nine|ten|twelve|dozen|some|an?)(?:\\s+(?:" + UNIT + ")\\b)?)\\s+(?:of\\s+)?(.+)$", "i");
var TRAILING_NUMBER = new RegExp("^(.+?)(?:\\s*(?:[-:\u00d7(]|\\bx)\\s*|\\s+)(\\d+(?:[.,]\\d+)?\\s*(?:(?:" + UNIT + ")\\b)?)\\s*\\)?$", "i");

function splitQuantity(item){
  var m = LEADING_NUMBER.exec(item);
  if(m) return {qty:tidy(m[1]), name:m[2]};
  m = LEADING_WORD.exec(item);
  if(m) return {qty:tidy(m[1]), name:m[2]};
  m = TRAILING_NUMBER.exec(item);
  if(m) return {qty:tidy(m[2]), name:m[1]};
  return {qty:null, name:item};
  function tidy(q){ q = String(q).split(/\s+/).filter(Boolean).join(" "); return /^an?$/i.test(q) ? "1" : q; }
}
function parseIngredients(text){
  if(!text || !String(text).trim()) return [];
  var out = [];
  String(text).split(SPLIT).forEach(function(raw){
    var item = String(raw).replace(LIST_MARKER, "").trim();
    if(!item) return;
    var s = splitQuantity(item);
    var name = cleanName(s.name);
    if(!name) return;
    out.push({name:name, quantity:s.qty, confidence:"high"});
  });
  return out;
}

// ---------- diets ----------
function asSet(value){
  if(!value) return [];
  var list = typeof value === "string" ? value.split(",") : value;
  return list.map(function(v){ return String(v).trim().toLowerCase(); }).filter(Boolean);
}
function customGroups(diet){
  if(typeof diet === "string" && /^custom:/i.test(diet.trim())){
    return diet.split(":").slice(1).join(":").split(",").map(function(g){ return g.trim(); })
      .filter(function(g){ return CUSTOM_DIET_GROUPS[g]; });
  }
  return [];
}
function notAllowed(diet){
  var banned = {}, groups = customGroups(diet), any = false;
  groups.forEach(function(g){ CUSTOM_DIET_GROUPS[g].forEach(function(x){ banned[x] = 1; any = true; }); });
  if(any) return banned;
  var d = asSet(diet), has = function(x){ return d.indexOf(x) >= 0; };
  function add(list){ list.forEach(function(x){ banned[x] = 1; }); }
  if(has("vegetarian") || has("veg")){ add(MEAT_FISH); add(EGG); }
  if(has("eggetarian")) add(MEAT_FISH);
  if(has("pescatarian")) add(MEAT_FISH.filter(function(x){ return FISH.indexOf(x) < 0; }));
  if(has("vegan")){ add(MEAT_FISH); add(EGG); add(DAIRY); }
  return banned;
}
function describeDiet(diet){
  var groups = customGroups(diet);
  if(groups.length) return "custom: does not eat " + groups.map(function(g){ return g.replace("-", " and "); }).join(", ");
  var d = asSet(diet), has = function(x){ return d.indexOf(x) >= 0; };
  if(has("vegetarian") || has("veg")) return "vegetarian: no meat, no fish and no eggs";
  if(has("eggetarian")) return "vegetarian but eggs are fine";
  if(has("vegan")) return "vegan: no meat, fish, eggs or dairy";
  if(has("pescatarian")) return "no meat, but fish and eggs are fine";
  if(has("non-vegetarian")) return "eats everything";
  return "no restrictions";
}
function dishBreaksDiet(dish, banned){
  var words = {};
  cleanName(dish).split(" ").forEach(function(w){ words[w] = 1; });
  return Object.keys(banned).some(function(item){
    var list = (DISH_WORDS[item] || []).concat([item]);
    return list.some(function(w){ return words[w]; });
  });
}

// ---------- matching ----------
// "red onion" counts as "onion", but "flattened rice" is NOT "rice",
// because flattened rice is a recipe ingredient in its own right.
function matches(fridgeName, recipeIngredient, known){
  if(fridgeName === recipeIngredient) return true;
  if(known[fridgeName]) return false;
  return (" " + fridgeName + " ").indexOf(" " + recipeIngredient + " ") >= 0;
}
function portionScale(profile, foodType){
  var p = profile || {};
  var household = Math.max(1, parseInt(p.household_size, 10) || 1);
  var appetite = APPETITE_SCALE[String(p.appetite || "average").toLowerCase()] || 1.0;
  return Math.round(household * appetite * 100) / 100;
}
function urgency(item){
  var d = item.days_left;
  if(typeof d === "number" && isFinite(d)) return 1.0 + Math.max(0, 7 - d);
  return 1.0;
}
function slotOk(meal, foodType){
  if(meal === "breakfast") return !!BREAKFAST_TYPES[foodType];
  return foodType !== "breakfast";
}
function uniq(names){
  var seen = {}, out = [];
  names.forEach(function(n){ if(!seen[n]){ seen[n] = 1; out.push(n); } });
  return out;
}

// ---------- the plan ----------
function makePlan(ingredients, profile, days, opts){
  var O = opts || {};
  var BOOK = O.recipes || RECIPES, STAPLE = O.staples || STAPLES;
  // dishes you told us you did not cook, and the portion correction your feedback earned
  var SKIP = {};
  (O.avoid || []).forEach(function(nm){ SKIP[String(nm).toLowerCase()] = 1; });
  var PMUL = (Number(O.portionMul) > 0) ? Number(O.portionMul) : 1;
  var d = parseInt(days, 10);
  if(!(d >= 1)) return {error:"Days has to be a whole number of at least 1."};
  profile = profile || {};
  var mealsPerDay = parseInt(profile.meals_per_day, 10); if(!(mealsPerDay >= 1)) mealsPerDay = 3;
  var slots = MEAL_SLOTS[Math.min(3, Math.max(1, mealsPerDay))];

  var fridge = (ingredients || []).filter(function(it){ return it && String(it.name || "").trim(); })
    .map(function(it){ return {item:it, name:canonical(it.name)}; });

  var known = {};
  BOOK.forEach(function(r){ r.ingredients.forEach(function(i){ known[i] = 1; }); });
  var wanted = asSet(profile.cuisines);          // empty means every cuisine
  var banned = notAllowed(profile.diet);
  var avoid = asSet(profile.avoid).map(canonical);

  var candidates = [], blockedByCuisine = 0, blockedByYou = 0;
  BOOK.forEach(function(recipe){
    var needs = recipe.ingredients;
    if(needs.some(function(i){ return banned[i]; })) return;
    if(dishBreaksDiet(recipe.name, banned)) return;
    var clash = needs.some(function(ing){
      return avoid.some(function(a){ return matches(ing, a, known) || matches(a, ing, known); });
    });
    if(clash) return;
    var uses = {}, cookable = true, usesAny = false;
    for(var k = 0; k < needs.length; k++){
      var ing = needs[k];
      if(STAPLE[ing]) continue;
      var hit = false;
      fridge.forEach(function(f, idx){ if(matches(f.name, ing, known)){ uses[idx] = 1; hit = true; usesAny = true; } });
      if(!hit){ cookable = false; break; }
    }
    if(!(cookable && usesAny)) return;
    if(SKIP[String(recipe.name).toLowerCase()]){ blockedByYou++; return; }
    if(wanted.length && wanted.indexOf(String(recipe.cuisine || "").toLowerCase()) < 0){ blockedByCuisine++; return; }
    candidates.push({recipe:recipe, uses:Object.keys(uses).map(Number)});
  });

  var urg = fridge.map(function(f){ return urgency(f.item); });
  var used = {}, chosen = {}, meals = [];
  for(var day = 1; day <= d; day++){
    for(var s = 0; s < slots.length; s++){
      var meal = slots[s];
      var options = candidates.filter(function(c){
        return !chosen[c.recipe.name] && slotOk(meal, c.recipe.food_type);
      });
      if(!options.length) continue;
      var last = meals.length ? meals[meals.length - 1].food_type : null;
      var best = null, bestScore = -Infinity;
      options.forEach(function(c){
        var fresh = 0, reused = 0;
        c.uses.forEach(function(i){ if(used[i]) reused += 0.5; else fresh += 3 * urg[i]; });
        var score = fresh + reused - (last === c.recipe.food_type ? 1 : 0);
        if(score > bestScore){ bestScore = score; best = c; }    // ties keep the earlier recipe
      });
      chosen[best.recipe.name] = 1;
      best.uses.forEach(function(i){ used[i] = 1; });
      meals.push({
        day:day, meal:meal, dish:best.recipe.name, food_type:best.recipe.food_type,
        uses:uniq(best.uses.slice().sort(function(a, b){ return a - b; }).map(function(i){ return fridge[i].item.name; })),
        cuisine:best.recipe.cuisine || "", steps:best.recipe.steps || [],
        portion_scale:Math.round(portionScale(profile, best.recipe.food_type) * PMUL * 100) / 100
      });
    }
  }
  var unused = uniq(fridge.filter(function(f, i){ return !used[i] && !STAPLE[f.name]; })
    .map(function(f){ return f.item.name; }));
  var usedNames = uniq(fridge.filter(function(f, i){ return used[i]; }).map(function(f){ return f.item.name; }));
  var slotsTotal = d * slots.length;
  return {meals:meals, unused:unused, usedNames:usedNames, slots:slotsTotal,
          empty:slotsTotal - meals.length, cookable:candidates.length,
          blockedByCuisine:blockedByCuisine, blockedByYou:blockedByYou,
          portionMul:PMUL, diet:describeDiet(profile.diet),
          cuisines:wanted};
}

// ---------- what one more ingredient would unlock ----------
// Counts dishes that become cookable if you had one more thing. No guessing:
// it re-runs the same cookable test with that item added.
function unlock(ingredients, profile, opts, limit){
  var O = opts || {}, BOOK = O.recipes || RECIPES;
  var base = makePlan(ingredients, profile, 1, opts);
  var have = {};
  (ingredients || []).forEach(function(it){ if(it && it.name) have[canonical(it.name)] = 1; });
  var wishlist = {};
  BOOK.forEach(function(r){ r.ingredients.forEach(function(i){ if(!have[i] && !(O.staples || STAPLES)[i]) wishlist[i] = 1; }); });
  var out = [];
  Object.keys(wishlist).forEach(function(extra){
    var test = (ingredients || []).concat([{name:extra}]);
    var p = makePlan(test, profile, 1, opts);
    var gain = p.cookable - base.cookable;
    if(gain > 0) out.push({name:extra, gain:gain});
  });
  out.sort(function(a, b){ return b.gain - a.gain || (a.name < b.name ? -1 : 1); });
  return out.slice(0, limit || 4);
}
// ==ENGINE-END==
if(typeof module !== "undefined") module.exports = {unlock, CUISINES, BASE, parseIngredients, cleanName, canonical, singular, splitQuantity,
  notAllowed, describeDiet, dishBreaksDiet, matches, portionScale, urgency, slotOk, makePlan, uniq,
  RECIPES, SYNONYMS, STAPLES, FSRC, CUSTOM_DIET_GROUPS};
