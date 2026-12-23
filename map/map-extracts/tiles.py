import math,urllib.request,os
n=2**15
x=lambda lo:int((lo+180)/360*n); y=lambda la:int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
X=(x(-2.430),x(-2.379)); Y=(y(51.943),y(51.917)); print(X,Y)
for i in range(X[0],X[1]+1):
  for j in range(Y[0],Y[1]+1):
    p=f'wide/t_{i}_{j}.png'
    if not os.path.exists(p): open(p,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/{i}/{j}.png').read())
