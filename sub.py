"""Exact, checked text swaps: from sub import sub; sub(path,[(old,new),...])"""
def sub(p,L):
    s=open(p,encoding='utf-8').read()
    for a,b in L:
        assert s.count(a)==1,(p,a[:60],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf-8',newline='\n').write(s)
