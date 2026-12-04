"""Pós-processamento do .pptx gerado pelo pptxgenjs, que não escreve transições nem animações.

1. Transição Morph (fallback: fade) em todos os slides menos o primeiro:
   1 s nos slides da construção do framework (objetos "!!camada"), 0,6 s nos demais.
2. Animações de entrada (fade, ao clicar): cada objeto com nome "@N:..." entra no clique N.
   Objetos do mesmo N entram juntos.

Uso: python pos_processar.py apresentacao.pptx
"""
import re
import shutil
import sys
import tempfile
import zipfile

from lxml import etree

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
}

TRANS = (
    '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
    '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
    '<p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="{dur}">'
    '<p159:morph option="byObject"/></p:transition></mc:Choice>'
    '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback>'
    "</mc:AlternateContent>"
)


def builds(xml_bytes):
    """Devolve {grupo: [(spid, tipo)]} para objetos nomeados "@N:..."."""
    root = etree.fromstring(xml_bytes)
    grupos = {}
    for el in root.iterfind(".//p:cSld/p:spTree/*", NS):
        tipo = etree.QName(el).localname
        c = el.find(".//p:cNvPr", NS)
        if c is None:
            continue
        m = re.match(r"@(\d+):", c.get("name", ""))
        if m:
            grupos.setdefault(int(m.group(1)), []).append((c.get("id"), tipo))
    return grupos


def timing_xml(grupos):
    ids = iter(range(3, 100000))
    clicks = []
    bld = []
    for n in sorted(grupos):
        efeitos = []
        for k, (spid, tipo) in enumerate(grupos[n]):
            a, b, c = next(ids), next(ids), next(ids)
            node = "clickEffect" if k == 0 else "withEffect"
            efeitos.append(
                f'<p:par><p:cTn id="{a}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
                f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                f'<p:set><p:cBhvr><p:cTn id="{b}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
                f'</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
                f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{c}" dur="400"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>'
                f"</p:childTnLst></p:cTn></p:par>"
            )
            if tipo == "sp":
                bld.append(f'<p:bldP spid="{spid}" grpId="0" animBg="1"/>')
        o, i = next(ids), next(ids)
        clicks.append(
            f'<p:par><p:cTn id="{o}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
            f'<p:par><p:cTn id="{i}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            + "".join(efeitos)
            + "</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>"
        )
    return (
        '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
        '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
        + "".join(clicks)
        + "</p:childTnLst></p:cTn>"
        '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
        '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
        "</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>"
        + (f"<p:bldLst>{''.join(bld)}</p:bldLst>" if bld else "")
        + "</p:timing>"
    )


def main(path):
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".pptx").name
    total = 0
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            m = re.fullmatch(r"ppt/slides/slide(\d+)\.xml", item.filename)
            if m:
                xml = data.decode("utf-8")
                extra = ""
                if int(m.group(1)) > 1 and "<p:transition" not in xml:
                    extra += TRANS.format(dur=1000 if "!!camada" in xml else 600)
                grupos = builds(data)
                if grupos and "<p:timing" not in xml:
                    extra += timing_xml(grupos)
                    total += len(grupos)
                xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + extra, 1)
                data = xml.encode("utf-8")
            zout.writestr(item, data)
    shutil.move(tmp, path)
    print(f"ok: {path} ({total} cliques de animação)")


if __name__ == "__main__":
    main(sys.argv[1])
