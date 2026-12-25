import sys; from PIL import Image
o_,cols,*f=sys.argv[1:]; cols=int(cols); I=[Image.open(x).convert('RGB').resize((560,315)) for x in f]; w,h=560,315; o=Image.new('RGB',(w*cols,h*-(-len(I)//cols))); [o.paste(i,((k%cols)*w,(k//cols)*h)) for k,i in enumerate(I)]; o.save(o_,quality=88)
