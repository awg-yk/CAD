import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch
from mpl_toolkits.mplot3d import proj3d, Axes3D

class Arrow3D(FancyArrowPatch):
    def __init__(s, p, d, **kw):
        super().__init__((0,0),(0,0), **kw); s.p=np.array(p); s.d=np.array(d)
    def do_3d_projection(s, renderer=None):
        x,y,z = proj3d.proj_transform(*zip(s.p, s.p+s.d), s.axes.M)
        s.set_positions((x[0],y[0]),(x[1],y[1])); return min(z)
    def draw(s, r): s.do_3d_projection(); super().draw(r)

fig = plt.figure(figsize=(11,8)); ax = fig.add_subplot(111, projection="3d", computed_zorder=False)
# mountain (elongated N-S, centered x=0)
X,Y = np.meshgrid(np.linspace(-3,3,120), np.linspace(-6,6,200))
H = 1.6*np.exp(-(X/0.9)**2)*(1/(1+np.exp((np.abs(Y)-5)*2.5)))
ax.plot_surface(X,Y,H, cmap="terrain", vmin=-1.2,vmax=2.2, alpha=.95, linewidth=0, antialiased=True, rstride=2, cstride=2, zorder=1)
ax.set_zlim(0,4); ax.set_box_aspect((11,12,2.6), zoom=1.35)

# isobars: wavy upstream (trough/ridge), deflected around the mountain, flat to the east
xs = np.linspace(-3,8,400); z0 = 2.4
for y0 in (4.2, 0.0, -4.2):
    y = y0 - 1.3*np.exp(-((xs-0.8)/1.2)**2) + 0.8*np.sin(1.4*(xs+3))*np.exp(-(xs/2.5)**2)*(1/(1+np.exp((xs-0.2)*4)))
    ax.plot(xs, y, z0, color="navy", lw=2.5, zorder=5)
    ax.plot(xs, np.full_like(xs,y0), z0, color="gray", lw=1, ls="--")
    ax.plot(xs, y, 0*xs, color="k", alpha=.25, lw=1)   # shadow on ground

ax.text(-2.8,5.8,z0+.3,"trough",fontsize=14,weight="bold"); ax.text(0.4,5.8,z0+.3,"ridge",fontsize=14,weight="bold")
ax.text(7,6,z0+.3,"High",fontsize=18,weight="bold"); ax.text(7,-6,z0+.3,"Low",fontsize=18,weight="bold")

def parcel(x,y,V,PGF,Co,fr,n):
    ax.scatter([x],[y],[z0],s=260,color="k",depthshade=False,zorder=10)
    ax.plot([x,x],[y,y],[0,z0],color="k",lw=.8,ls=":")
    for v,c,l,w,off in ((V,"k","V",4,(0,0)),(PGF,"tab:red","PGF",2,(0,0)),(Co,"tab:blue","Co",2,(0,0)),(fr,"tab:green","friction",2,(0,0))):
        if np.hypot(*v)<1e-6: continue
        ax.add_artist(Arrow3D((x,y,z0),(v[0],v[1],0),mutation_scale=22,lw=w,color=c,arrowstyle="-|>",zorder=11))
        ax.text(x+v[0]*1.2,y+v[1]*1.25,z0+.2,l,color=c,fontsize=12,weight="bold",zorder=12)
    ax.text(x+.2,y-.5,z0-.2,n,fontsize=16,weight="bold")
parcel(5,3.6,(-2,0),(0,-1.6),(-.4,1.4),(1.2,0),"①")
parcel(2.9,0.3,(-1.2,0),(0,-1.5),(-.2,1.0),(.8,0),"②")
parcel(1.8,-3.6,(0,-.9),(0,-1.5),(-.9,0),(0,.7),"③")

ax.set_axis_off(); ax.set_xlim(-3,8); ax.set_ylim(-6,6); ax.view_init(elev=33, azim=-82)
ax.set_title("Fig.1 (3D) Force balance of air parcels around a mountain ridge\nV: wind, PGF: pressure-gradient force, Co: Coriolis force, friction",fontsize=12)
plt.subplots_adjust(0,0,1,.93); plt.savefig("fig1_3d.png", dpi=200, bbox_inches="tight")
