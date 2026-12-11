import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter
from matplotlib.patches import FancyArrowPatch
from mpl_toolkits.mplot3d import proj3d

class Arrow3D(FancyArrowPatch):
    def __init__(s, p, d, **kw):
        super().__init__((0,0),(0,0), **kw); s.p=np.array(p); s.d=np.array(d)
    def do_3d_projection(s, renderer=None):
        x,y,z = proj3d.proj_transform(*zip(s.p, s.p+s.d), s.axes.M)
        s.set_positions((x[0],y[0]),(x[1],y[1])); return min(z)
    def draw(s, r): s.do_3d_projection(); super().draw(r)

z0=2.4
fig=plt.figure(figsize=(8,7.5)); ax=fig.add_subplot(111,projection="3d",computed_zorder=False)
X,Y=np.meshgrid(np.linspace(-3,3,70),np.linspace(-6,6,110))
H=1.6*np.exp(-(X/0.9)**2)/(1+np.exp((np.abs(Y)-5)*2.5))
ax.plot_surface(X,Y,H,cmap="terrain",vmin=-1.2,vmax=2.2,alpha=.95,linewidth=0,rstride=2,cstride=2,zorder=1)
xs=np.linspace(-3,8,300)
for y0 in (4.2,0,-4.2):
    y=y0-1.3*np.exp(-((xs-.8)/1.2)**2)+.8*np.sin(1.4*(xs+3))*np.exp(-(xs/2.5)**2)/(1+np.exp((xs-.2)*4))
    ax.plot(xs,y,z0,color="navy",lw=2.2,zorder=5)
ax.text(-2.8,5.8,z0+.3,"trough",fontsize=12,weight="bold"); ax.text(.4,5.8,z0+.3,"ridge",fontsize=12,weight="bold")
ax.text(7,6,z0+.3,"High",fontsize=16,weight="bold"); ax.text(7,-6,z0+.3,"Low",fontsize=16,weight="bold")
ax.set_axis_off(); ax.set_xlim(-3,8); ax.set_ylim(-6,6); ax.set_zlim(0,4); ax.set_box_aspect((11,12,2.6),zoom=1.35)

# keyframes (parcel 1 -> 2 -> 3): pos, V, PGF, Co, friction
K=np.array([[5,3.6,-2,0,0,-1.6,-.4,1.4,1.2,0],
            [2.9,.3,-1.2,0,0,-1.5,-.2,1.0,.8,0],
            [1.8,-3.6,0,-.9,0,-1.5,-.9,0,0,.7]])
N=90; t=np.linspace(0,2,N)
D=np.array([[np.interp(ti,[0,1,2],K[:,c]) for c in range(10)] for ti in t])
cols=[("V","k",4),("PGF","tab:red",2),("Co","tab:blue",2),("friction","tab:green",2)]
dyn=[]
def upd(i):
    global dyn
    for a in dyn: a.remove()
    dyn=[]; d=D[i]; x,y=d[0],d[1]
    dyn.append(ax.plot(D[:i+1,0],D[:i+1,1],z0,color="k",lw=1.5,ls="--",zorder=6)[0])
    dyn.append(ax.scatter([x],[y],[z0],s=240,color="k",depthshade=False,zorder=10))
    for k,(n,c,w) in enumerate(cols):
        v=d[2+2*k:4+2*k]
        if np.hypot(*v)<.05: continue
        dyn.append(ax.add_artist(Arrow3D((x,y,z0),(v[0],v[1],0),mutation_scale=22,lw=w,color=c,arrowstyle="-|>",zorder=11)))
        dyn.append(ax.text(x+v[0]*1.2,y+v[1]*1.25,z0+.2,n,color=c,fontsize=11,weight="bold",zorder=12))
    ph=min(int(round(t[i])),2)+1 if abs(t[i]-round(t[i]))<.06 else None
    dyn.append(ax.text2D(.03,.95,f"t = {i/(N-1):.2f}  (①→②→③)",transform=ax.transAxes,fontsize=13,weight="bold"))
    ax.view_init(elev=33, azim=-82+12*np.sin(2*np.pi*i/N))
    return dyn
ani=FuncAnimation(fig,upd,frames=N,interval=80)
ani.save("fig1_anim.gif",writer=PillowWriter(fps=12),dpi=80)
