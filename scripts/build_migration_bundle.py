import csv
import html as html_lib
import json
import os
import re
from collections import defaultdict

EXPORT_DIR = r"C:\Users\Srijan Rai\.gemini\antigravity\brain\f3fbb576-ee15-4017-a7bc-edcda42422a6\scratch\syrn_export"
OUT_DIR = r"c:\Users\Srijan Rai\Desktop\Syrn\data\migration"
os.makedirs(OUT_DIR, exist_ok=True)

gql_products = json.load(open(f"{EXPORT_DIR}/gql_products.json", encoding="utf-8"))
rest_products = json.load(open(f"{EXPORT_DIR}/rest_products.json", encoding="utf-8"))
collections = json.load(open(f"{EXPORT_DIR}/collections.json", encoding="utf-8"))
html_details = json.load(open(f"{EXPORT_DIR}/html_details.json", encoding="utf-8"))
html_errors = json.load(open(f"{EXPORT_DIR}/html_errors.json", encoding="utf-8")) if os.path.exists(f"{EXPORT_DIR}/html_errors.json") else []
pages_data = json.load(open(f"{EXPORT_DIR}/pages_data.json", encoding="utf-8"))

rest_by_handle = {p["handle"]: p for p in rest_products}

# Build collection membership lookup: handle -> [(collection_handle, position)]
handle_to_collections = defaultdict(list)
for c in collections:
    for idx, h in enumerate(c.get("product_handles", [])):
        handle_to_collections[h].append((c["handle"], idx))

def slugify(val: str) -> str:
    val = re.sub(r"['’]", "", val.lower())
    val = re.sub(r"[^a-z0-9]+", "-", val)
    return val.strip("-")

def normalize_category(product_type: str, title: str, tags: list[str]) -> str:
    pt = (product_type or "").lower()
    t = (title or "").lower()
    tag_str = " ".join(tags).lower()
    if "gift card" in pt:
        return "gift-cards"
    if re.search(r"\b(set|2-piece|3-piece|4-piece|bundle)\b", t):
        return "sets"
    if pt == "bras":
        return "bras"
    if pt == "bralettes" or "bralette" in t:
        return "bralettes"
    if pt == "panties" or any(x in t for x in ["thong", "bikini", "brief", "hipster", "cheeky", "g-string"]):
        return "panties"
    if pt in ("corset", "basque") or any(x in t for x in ["corset", "basque", "bustier"]):
        return "corsets"
    if pt == "bodysuit" or "bodysuit" in t:
        return "bodysuits"
    if pt == "accessories" or any(x in t for x in ["gift bag", "garter", "stocking", "pasties"]):
        return "accessories"
    if " bra" in t:
        return "bras"
    if pt == "apparel" or "comfy" in tag_str or any(x in t for x in ["lounge", "pajama", "sleep", "short", "tee", "tank", "sweat", "robe", "cami", "pant", "skirt"]):
        return "lounge-sleep"
    if pt == "intimate apparel":
        return "lingerie"
    return "lingerie"

def parse_bra_size(size: str):
    m = re.match(r"^(\d{2})([A-Z/]+)$", size.strip().upper())
    if m:
        return m.group(1), m.group(2)
    return None, None

def classify_media_role(url: str, media_type: str, idx: int) -> str:
    u = url.upper()
    if media_type == "VIDEO":
        return "CAMPAIGN_VIDEO" if "CAMP_" in u else "DEMO_VIDEO"
    if idx == 0:
        return "MAIN"
    if "CAMP_" in u or "ARCHIVE-" in u:
        return "CAMPAIGN"
    if "_FR_" in u:
        return "FRONT"
    if "_BK_" in u:
        return "BACK"
    if "_SD_" in u:
        return "SIDE"
    if "_DT_" in u:
        return "DETAIL"
    if "_MO_" in u:
        return "LIFESTYLE"
    return "GALLERY"

def extract_swatch(p):
    mf = p.get("metafield")
    nodes = ((mf or {}).get("references") or {}).get("nodes") or []
    hex_code = None
    img_url = None
    name = None
    groups = []
    if nodes:
        for f in nodes[0].get("fields", []):
            k = f.get("key")
            if k == "hex_code":
                hex_code = f.get("value")
            elif k == "name":
                name = f.get("value")
            elif k == "image":
                img_url = (((f.get("reference") or {}).get("image")) or {}).get("url")
            elif k == "groups":
                groups = [x.strip() for x in (f.get("value") or "").split(",") if x.strip()]
    # Fallback to product options
    if not name:
        for opt in p.get("options", []):
            if "color" in opt["name"].lower() and opt.get("values"):
                name = opt["values"][0]
                break
    return {
        "name": name or "Signature",
        "hex": hex_code,
        "imageUrl": img_url,
        "groups": groups,
    }

def clean_title_for_group(title: str, color_name: str) -> str:
    if color_name and title.lower().endswith(f" - {color_name.lower()}"):
        return title[: -len(f" - {color_name}")].strip()
    if color_name and title.lower().endswith(f" – {color_name.lower()}"):
        return title[: -len(f" – {color_name}")].strip()
    # Also handle cases where title ends with " - Color" matching option1
    return title.strip()

# Build global single-color name -> codes map across all 725 source colorways
global_name_codes = defaultdict(set)
for p in gql_products:
    sw = extract_swatch(p)
    last_seg = p["handle"].split("-")[-1].upper()
    cc = last_seg if 2 <= len(last_seg) <= 4 and last_seg.isalpha() else ""
    cn = sw["name"].strip().lower()
    if cc and "/" not in cn and "," not in cn:
        global_name_codes[cn].add(cc)

MANUAL_COLOR_ALIASES = {
    "LVN": {"LVN", "LVM", "LOVEMENOT"},
    "LVM": {"LVN", "LVM", "LOVEMENOT"},
    "SWK": {"SWK", "SWC", "SHIPWRECKED"},
    "SWC": {"SWK", "SWC", "SHIPWRECKED"},
    "BSS": {"BSS", "SKYBLUE", "BLUESKYSPARKLE"},
    "BIT": {"BIT", "BITE"},
    "BWF": {"BWF", "PWF", "PILLOWFIGHT"},
    "PWF": {"PWF", "BWF", "PILLOWFIGHT"},
    "FST": {"FST", "FSH", "TIF", "THI", "FRESHSHEETS", "THINICE"},
    "FSH": {"FSH", "FST", "FRESHSHEETS"},
    "TIF": {"TIF", "THI", "FST", "THINICE"},
    "THI": {"THI", "TIF", "THINICE"},
    "AFD": {"AFD", "AFTERDARK"},
    "CHE": {"CHE", "CHEERIO"},
    "DWM": {"DWM", "DEWME"},
    "DPR": {"DPR", "DEEPER"},
    "PUT": {"PUT", "PTC", "POUT"},
    "PTC": {"PTC", "PUT", "POUT"},
    "BAM": {"BAM", "BMC", "EXHIBITIONIST"},
    "BMC": {"BMC", "BAM", "EXHIBITIONIST", "CHE"},
    "WNM": {"WNM", "WINEME"},
    "FLD": {"FLD", "FLUSHED"},
    "SGP": {"SGP", "SUGARPLUM"},
    "BDH": {"BDH", "BEDHEAD"},
    "BAB": {"BAB", "BABE"},
    "EVB": {"EVB", "EVENINGBLUE"},
    "BNP": {"BNP", "BROWNIEPOINTS"},
    "BYP": {"BYP", "BERRYPIE"},
    "FFB": {"FFB", "FIREFIGHTER"},
}

def color_tokens_for_cw(color_name: str, color_code: str | None) -> set[str]:
    tokens = set()
    if color_code:
        cc = color_code.upper()
        tokens.add(cc)
        tokens |= MANUAL_COLOR_ALIASES.get(cc, set())
    for part in re.split(r"[/,&-]+", color_name):
        part = re.sub(r"\s*-\s*(satin|twill)$", "", part.strip(), flags=re.I).strip()
        if not part:
            continue
        compact = re.sub(r"[^a-zA-Z0-9]", "", part).upper()
        if len(compact) >= 3:
            tokens.add(compact)
        for mapped_code in global_name_codes.get(part.lower(), set()):
            tokens.add(mapped_code)
            tokens |= MANUAL_COLOR_ALIASES.get(mapped_code, set())
    return tokens

# Group all 725 source products into canonical style groups
grouped = defaultdict(list)
for p in gql_products:
    sw = extract_swatch(p)
    tags = p.get("tags", [])
    yg = next((t for t in tags if t.startswith("YGroup_")), None)
    sn = next((t for t in tags if t.startswith("StyleNumber:")), None)
    base_title = clean_title_for_group(p["title"], sw["name"])
    is_set = "set" in base_title.lower() or any(t.lower().startswith("set:") for t in tags)
    group_key = f"{(yg or sn or p['handle']).lower()}|{(p.get('productType') or '').lower()}|{'set' if is_set else 'single'}|{base_title.lower()}"
    grouped[group_key].append((p, sw, base_title))

canonical_products = []
media_manifest = []
csv_rows = []
used_slugs = set()

source_stats = {
    "sourceProducts": len(gql_products),
    "sourceVariants": 0,
    "sourceImages": 0,
    "sourceVideos": 0,
    "rawSourceImages": 0,
    "rawSourceVideos": 0,
    "filteredCrossColorImages": 0,
    "filteredCrossColorVideos": 0,
    "missingDescriptions": 0,
    "htmlScrapedCount": len(html_details),
    "htmlErrorsCount": len(html_errors),
}

ygroup_to_slugs = defaultdict(set)

for group_key, members in grouped.items():
    # Pick primary member (prefer one with html_details and available)
    members_sorted = sorted(
        members,
        key=lambda item: (
            0 if item[0]["handle"] in html_details else 1,
            0 if item[0].get("availableForSale") else 1,
            item[0]["handle"],
        ),
    )
    primary_p, primary_sw, base_title = members_sorted[0]
    tags = sorted(set(t for m in members for t in m[0].get("tags", [])))
    yg = next((t for t in tags if t.startswith("YGroup_")), None)
    sn_tag = next((t for t in tags if t.startswith("StyleNumber:")), None)
    style_number = sn_tag.split(":", 1)[1] if sn_tag and ":" in sn_tag else None

    base_slug = slugify(base_title) or primary_p["handle"]
    slug = base_slug
    if slug in used_slugs:
        suffix = slugify(style_number or primary_p["productType"] or primary_p["handle"])
        slug = f"{base_slug}-{suffix}" if suffix else f"{base_slug}-{len(used_slugs)}"
    while slug in used_slugs:
        slug = f"{slug}-2"
    used_slugs.add(slug)

    if yg:
        ygroup_to_slugs[yg].add(slug)

    # Find best HTML enrichment across members of the same style
    html_info = None
    for m_p, _, _ in members_sorted:
        cand = html_details.get(m_p["handle"])
        if cand and (cand.get("highlightAccordion") or cand.get("guideQA") or cand.get("setData")):
            html_info = cand
            break
    if not html_info:
        for m_p, _, _ in members_sorted:
            if m_p["handle"] in html_details:
                html_info = html_details[m_p["handle"]]
                break

    ha = (html_info or {}).get("highlightAccordion") or {}
    guide_qa = (html_info or {}).get("guideQA") or []
    set_data = (html_info or {}).get("setData")
    eyebrow_aesthetic = (html_info or {}).get("eyebrowAesthetic")
    if not eyebrow_aesthetic:
        for cand_aes in ["Seductress", "Romantic", "Comfy", "Playful"]:
            if cand_aes in tags:
                eyebrow_aesthetic = cand_aes
                break

    fabric_comp = ha.get("garmentComposition")
    if not fabric_comp:
        for qa in guide_qa:
            if "made from" in qa.get("question", "").lower():
                fabric_comp = qa.get("answer")
                break

    care_instructions = None
    for qa in guide_qa:
        if "care for" in qa.get("question", "").lower():
            care_instructions = qa.get("answer")
            break
    if not care_instructions:
        care_instructions = "Follow the care label supplied with this piece. Hand wash cold with gentle detergent and lay flat to dry to preserve lace, hardware, and elasticity."

    fit_bullets = [b.get("content") for b in (ha.get("fit") or []) if b.get("content")]
    fit_notes = " ".join(re.sub(r"<[^>]+>", "", x) for x in fit_bullets) if fit_bullets else None

    desc_plain = (primary_p.get("description") or "").strip()
    desc_html = (primary_p.get("descriptionHtml") or "").strip()
    if not desc_plain:
        source_stats["missingDescriptions"] += 1
        desc_plain = f"{base_title} crafted by SYRN."

    category = normalize_category(primary_p.get("productType") or "", base_title, tags)
    is_set = category == "sets" or bool(set_data)

    # Size guide type
    sg_type = "apparel"
    if category == "bras":
        sg_type = "bras"
    elif category == "bralettes":
        sg_type = "bralettes"
    elif category == "panties":
        sg_type = "panties"
    elif "mens" in " ".join(tags).lower() or "boyfriend" in base_title.lower():
        sg_type = "mens"

    # Occasion tags
    occasion_tags = []
    tag_l = " ".join(tags).lower()
    if "comfy" in tag_l or category == "lounge-sleep":
        occasion_tags.extend(["Everyday Comfort", "Weekend Lounge"])
    if "seductress" in tag_l or "date" in tag_l or category in ("corsets", "bodysuits"):
        occasion_tags.append("Date Night")
    if "bridal" in tag_l or "pillow fight" in tag_l:
        occasion_tags.append("Bridal")
    if is_set or "gift" in tag_l or category == "accessories":
        occasion_tags.append("Special Gifts")

    # Aggregate collection memberships across all colorways of this canonical product
    coll_pos = {}
    for m_p, _, _ in members:
        for ch, pos in handle_to_collections.get(m_p["handle"], []):
            if ch not in coll_pos or pos < coll_pos[ch]:
                coll_pos[ch] = pos

    is_bestseller = "bestsellers" in coll_pos or "Best Sellers" in tags
    is_new_arrival = "new-arrivals" in coll_pos or any("new" in t.lower() for t in tags)

    colorways_out = []
    variants_out = []
    media_out = []
    all_prices = []
    all_compare = []
    total_stock = 0

    cw_raw_media = {}
    cw_tokens = {}

    for cw_idx, (m_p, m_sw, _) in enumerate(members_sorted):
        cw_handle = m_p["handle"]
        m_html = html_details.get(cw_handle) or {}
        barcodes = m_html.get("barcodes") or {}
        rest_p = rest_by_handle.get(cw_handle) or {}
        rest_variants_by_id = {str(rv["id"]): rv for rv in rest_p.get("variants", [])}

        # Derive color code from handle suffix if short alpha code
        last_seg = cw_handle.split("-")[-1].upper()
        color_code = last_seg if 2 <= len(last_seg) <= 4 and last_seg.isalpha() else None
        cw_tokens[cw_handle] = color_tokens_for_cw(m_sw["name"], color_code)
        cw_raw_media[cw_handle] = (m_p["media"]["nodes"], m_sw["name"], m_p["title"])

        cw_obj = {
            "sourceShopifyId": m_p["id"],
            "sourceHandle": cw_handle,
            "sourceTitle": m_p["title"],
            "colorName": m_sw["name"],
            "colorCode": color_code,
            "swatchHex": m_sw["hex"],
            "swatchImageUrl": m_sw["imageUrl"],
            "swatchGroups": m_sw["groups"],
            "available": bool(m_p.get("availableForSale")),
            "position": cw_idx,
            "seoTitle": (m_p.get("seo") or {}).get("title") or m_p["title"],
            "seoDescription": (m_p.get("seo") or {}).get("description") or desc_plain[:155],
        }
        colorways_out.append(cw_obj)

        # Variants
        for v_idx, v in enumerate(m_p["variants"]["nodes"]):
            source_stats["sourceVariants"] += 1
            raw_vid = v["id"].split("/")[-1]
            rv = rest_variants_by_id.get(raw_vid) or {}
            price_cents = int(round(float(v["price"]["amount"]) * 100))
            cmp_amt = v["compareAtPrice"]["amount"] if v.get("compareAtPrice") else None
            compare_cents = int(round(float(cmp_amt) * 100)) if cmp_amt else None
            all_prices.append(price_cents)
            if compare_cents and compare_cents > price_cents:
                all_compare.append(compare_cents)

            inv_qty = v.get("quantityAvailable")
            if inv_qty is None:
                inv_qty = 10 if v.get("availableForSale") else 0
            total_stock += inv_qty

            size_opt = next(
                (so["value"] for so in v.get("selectedOptions", []) if "size" in so["name"].lower() or "value" in so["name"].lower()),
                v.get("title", "OS").split("/")[-1].strip(),
            )
            band, cup = parse_bra_size(size_opt)
            sku = (v.get("sku") or f"SYRN-{raw_vid}").strip()

            v_obj = {
                "sourceVariantId": v["id"],
                "sourceHandle": cw_handle,
                "sku": sku,
                "barcode": barcodes.get(sku),
                "title": v["title"],
                "colorName": m_sw["name"],
                "sizeName": size_opt,
                "bandSize": band,
                "cupSize": cup,
                "priceCents": price_cents,
                "compareAtPriceCents": compare_cents,
                "inventoryQty": inv_qty,
                "available": bool(v.get("availableForSale")) and inv_qty > 0,
                "position": len(variants_out),
                "imageUrl": (v.get("image") or {}).get("url") or (rv.get("featured_image") or {}).get("src"),
                "weightGrams": rv.get("grams"),
            }
            variants_out.append(v_obj)

            csv_rows.append({
                "canonical_slug": slug,
                "product_title": base_title,
                "category": category,
                "product_type": primary_p.get("productType") or "",
                "collection_aesthetic": eyebrow_aesthetic or "",
                "style_number": style_number or "",
                "source_handle": cw_handle,
                "source_product_id": m_p["id"],
                "color_name": m_sw["name"],
                "swatch_hex": m_sw["hex"] or "",
                "size": size_opt,
                "sku": sku,
                "price_usd": f"{price_cents / 100:.2f}",
                "compare_at_usd": f"{compare_cents / 100:.2f}" if compare_cents else "",
                "available": v_obj["available"],
                "inventory_qty": inv_qty,
                "fabric": fabric_comp or "",
            })

    # Per-colorway strict media filtering (removes cross-colorway Shopify gallery clutter)
    vid_scores = defaultdict(list)
    cw_tagged = {}
    for cw_obj in colorways_out:
        sh = cw_obj["sourceHandle"]
        raw_nodes, color_label, raw_title = cw_raw_media[sh]
        my_toks = cw_tokens[sh]
        other_toks = set()
        for oh, otoks in cw_tokens.items():
            if oh != sh:
                other_toks |= (otoks - my_toks)

        tagged = []
        for m_idx, med in enumerate(raw_nodes):
            mtype = med.get("mediaContentType")
            if mtype == "VIDEO":
                source_stats["rawSourceVideos"] += 1
                tagged.append((m_idx, med, "VIDEO"))
            elif mtype == "IMAGE":
                source_stats["rawSourceImages"] += 1
                img = med.get("image") or {}
                url = img.get("url") or ""
                if not url:
                    continue
                if len(colorways_out) <= 1:
                    tagged.append((m_idx, med, "MINE"))
                else:
                    fname = url.split("/")[-1].split("?")[0].upper()
                    parts = set(re.split(r"[_\-\.]", fname))
                    is_mine = bool(my_toks & parts) or any(len(t) >= 5 and t in fname for t in my_toks)
                    is_other = bool(other_toks & parts) or any(len(t) >= 5 and t in fname for t in other_toks)
                    if is_mine:
                        tagged.append((m_idx, med, "MINE"))
                    elif is_other:
                        tagged.append((m_idx, med, "FOREIGN"))
                    else:
                        tagged.append((m_idx, med, "NEUTRAL"))
        cw_tagged[sh] = tagged

        first_foreign_idx = next((i for i, (_, _, t) in enumerate(tagged) if t == "FOREIGN"), len(tagged))
        for i, (_, med, t) in enumerate(tagged):
            if t == "VIDEO":
                sources = med.get("sources") or []
                mp4_1080 = next((s["url"] for s in sources if s.get("format") == "mp4" and s.get("height") == 1080), None)
                mp4_any = next((s["url"] for s in sources if s.get("format") == "mp4"), None)
                vurl = (mp4_1080 or mp4_any or (sources[0]["url"] if sources else "")).split("?")[0]
                prev_tag = tagged[i - 1][2] if i > 0 else "NONE"
                next_tag = tagged[i + 1][2] if i + 1 < len(tagged) else "NONE"
                sandwiched = (1 if prev_tag == "MINE" else 0) + (1 if next_tag == "MINE" else 0)
                before_foreign = 1 if i < first_foreign_idx else 0
                vid_scores[vurl].append((before_foreign, sandwiched, -i, sh))

    vid_owners = {}
    for vbase, cands in vid_scores.items():
        max_bf = max(c[0] for c in cands)
        bf_cands = [c for c in cands if c[0] == max_bf]
        max_sw = max(c[1] for c in bf_cands)
        vid_owners[vbase] = {c[3] for c in bf_cands if c[1] == max_sw}

    for cw_obj in colorways_out:
        sh = cw_obj["sourceHandle"]
        _, color_label, raw_title = cw_raw_media[sh]
        tagged = cw_tagged[sh]
        kept = []
        for m_idx, med, t in tagged:
            if t in ("MINE", "NEUTRAL"):
                kept.append((m_idx, med))
            elif t == "FOREIGN":
                source_stats["filteredCrossColorImages"] += 1
            elif t == "VIDEO":
                sources = med.get("sources") or []
                mp4_1080 = next((s["url"] for s in sources if s.get("format") == "mp4" and s.get("height") == 1080), None)
                mp4_any = next((s["url"] for s in sources if s.get("format") == "mp4"), None)
                vbase = (mp4_1080 or mp4_any or (sources[0]["url"] if sources else "")).split("?")[0]
                if len(colorways_out) <= 1 or sh in vid_owners.get(vbase, set()):
                    kept.append((m_idx, med))
                else:
                    source_stats["filteredCrossColorVideos"] += 1

        if not any(med.get("mediaContentType") == "IMAGE" for _, med in kept):
            first_img = next(((m_idx, med) for m_idx, med, _ in tagged if med.get("mediaContentType") == "IMAGE"), None)
            if first_img:
                kept.insert(0, first_img)
                source_stats["filteredCrossColorImages"] = max(0, source_stats["filteredCrossColorImages"] - 1)

        for local_idx, (m_idx, med) in enumerate(kept):
            mtype = med.get("mediaContentType")
            if mtype == "VIDEO":
                source_stats["sourceVideos"] += 1
                sources = med.get("sources") or []
                mp4_1080 = next((s["url"] for s in sources if s.get("format") == "mp4" and s.get("height") == 1080), None)
                mp4_any = next((s["url"] for s in sources if s.get("format") == "mp4"), None)
                url = mp4_1080 or mp4_any or (sources[0]["url"] if sources else "")
                prev = (med.get("previewImage") or {}).get("url")
                w = (med.get("previewImage") or {}).get("width")
                h = (med.get("previewImage") or {}).get("height")
                role = classify_media_role(url, "VIDEO", local_idx)
                m_obj = {
                    "sourceMediaId": med.get("id"),
                    "sourceHandle": sh,
                    "colorName": color_label,
                    "mediaType": "VIDEO",
                    "role": role,
                    "url": url,
                    "previewImageUrl": prev,
                    "videoSourcesJson": sources,
                    "altText": med.get("alt") or raw_title,
                    "width": w,
                    "height": h,
                    "aspectRatio": round(w / h, 3) if w and h else None,
                    "position": len(media_out),
                }
                media_out.append(m_obj)
                media_manifest.append({
                    "canonicalSlug": slug,
                    "sourceHandle": sh,
                    "colorName": color_label,
                    "mediaType": "VIDEO",
                    "role": role,
                    "originalUrl": url,
                    "previewImageUrl": prev,
                    "position": local_idx,
                    "altText": m_obj["altText"],
                })
            elif mtype == "IMAGE":
                source_stats["sourceImages"] += 1
                img = med.get("image") or {}
                url = img.get("url") or ""
                if not url:
                    continue
                w = img.get("width")
                h = img.get("height")
                role = classify_media_role(url, "IMAGE", local_idx)
                m_obj = {
                    "sourceMediaId": med.get("id") or img.get("id"),
                    "sourceHandle": sh,
                    "colorName": color_label,
                    "mediaType": "IMAGE",
                    "role": role,
                    "url": url,
                    "previewImageUrl": None,
                    "videoSourcesJson": None,
                    "altText": img.get("altText") or med.get("alt") or f"{base_title} in {color_label}",
                    "width": w,
                    "height": h,
                    "aspectRatio": round(w / h, 3) if w and h else None,
                    "position": len(media_out),
                }
                media_out.append(m_obj)
                media_manifest.append({
                    "canonicalSlug": slug,
                    "sourceHandle": sh,
                    "colorName": color_label,
                    "mediaType": "IMAGE",
                    "role": role,
                    "originalUrl": url,
                    "position": local_idx,
                    "width": w,
                    "height": h,
                    "altText": m_obj["altText"],
                })

    base_price_cents = min(all_prices) if all_prices else 0
    compare_price_cents = max(all_compare) if all_compare else None

    canonical_products.append({
        "slug": slug,
        "sourceGroupKey": group_key,
        "styleNumber": style_number,
        "ygroup": yg,
        "title": base_title,
        "subtitle": eyebrow_aesthetic,
        "description": desc_plain,
        "descriptionHtml": desc_html,
        "productType": primary_p.get("productType") or "Lingerie",
        "category": category,
        "vendor": primary_p.get("vendor") or "SYRN",
        "tags": tags,
        "eyebrowAesthetic": eyebrow_aesthetic,
        "eyebrowCollection": (html_info or {}).get("eyebrowCollection"),
        "occasionTags": sorted(set(occasion_tags)),
        "fabricComposition": fabric_comp,
        "careInstructions": care_instructions,
        "fitNotes": fit_notes,
        "detailsJson": {
            "reasonsToCommit": (ha.get("reasonsToCommit") or {}).get("items") or [],
            "details": [re.sub(r"<[^>]+>", "", d.get("content", "")) for d in (ha.get("details") or []) if d.get("content")],
            "fit": [re.sub(r"<[^>]+>", "", f.get("content", "")) for f in (ha.get("fit") or []) if f.get("content")],
            "guideQA": guide_qa,
        },
        "specificationsJson": {
            "styleNumber": style_number,
            "productType": primary_p.get("productType"),
            "aesthetic": eyebrow_aesthetic,
            "availableColorsCount": len(colorways_out),
            "sizeGuideType": sg_type,
        },
        "sizeGuideType": sg_type,
        "isSet": is_set,
        "setDataJson": set_data,
        "basePriceCents": base_price_cents,
        "compareAtPriceCents": compare_price_cents,
        "isBestseller": is_bestseller,
        "isNewArrival": is_new_arrival,
        "isFeatured": is_bestseller or is_set,
        "seoTitle": base_title,
        "seoDescription": html_lib.unescape((primary_p.get("seo") or {}).get("description") or desc_plain)[:160],
        "totalStock": total_stock,
        "collectionHandles": [{"handle": ch, "position": pos} for ch, pos in sorted(coll_pos.items(), key=lambda x: x[1])],
        "colorways": colorways_out,
        "variants": variants_out,
        "media": media_out,
    })

# Build related product links (matching sets & complete the look within YGroup)
relations = []
for yg, slugs in ygroup_to_slugs.items():
    slug_list = sorted(slugs)
    if len(slug_list) > 1:
        for s1 in slug_list:
            for s2 in slug_list:
                if s1 != s2:
                    relations.append({"fromSlug": s1, "toSlug": s2, "type": "MATCHING_SET"})

# Clean collections output
collections_out = []
AESTHETICS = {"seductress", "romantic", "comfy", "playful"}
OCCASIONS = {"date-night", "bridal-edit", "birthday", "going-out", "hibernation-nation", "gift-shop", "gifts-bundles"}
CATEGORIES = {"bras", "bralettes", "panties", "corsets-bodysuits", "lingerie", "accessories", "sets", "attire"}
PORTRAIT_COLL_OVERRIDES = {
    "seductress": "https://cdn.shopify.com/s/files/1/0603/6743/7899/files/ECOM_SD_AATA_03_SY-SB-10012_PWF_TOP_FR_MO_SHOT01_E3ZBR.jpg?v=1774306777",
    "romantic": "https://cdn.shopify.com/s/files/1/0603/6743/7899/files/ECOM_RM_ROMFAL26_37_SY-SB-10002_SY-PI-10018_SGP_BODY_FR_SM_SHOT01_9TE2V.jpg?v=1794512531",
    "comfy": "https://cdn.shopify.com/s/files/1/0603/6743/7899/files/ECOM_CM_CCK_36_SY-TA-10222_SY-BI-10177_SY-TI-10178_WAT_BODY_FR_BL_SHOT06_IVO20.jpg?v=1792182043",
    "playful": "https://cdn.shopify.com/s/files/1/0603/6743/7899/files/ECOM_PL_CRUSH_09_SY-TA-10146_SY-BA-10145_FFB_BODY_FR_BL_SHOT01_OFU12_de188c3d-a2e1-4c75-98af-2cccd69bf4d7.jpg?v=1791928084",
    "my-first-rodeo": "https://cdn.shopify.com/s/files/1/0603/6743/7899/files/260217_SYRN_L9_PillowFight_MFR_0024.jpg?v=1774984974",
}

for idx, c in enumerate(collections):
    h = c["handle"]
    grp = "CURATED"
    if h in AESTHETICS: grp = "AESTHETIC"
    elif h in OCCASIONS: grp = "OCCASION"
    elif h in CATEGORIES: grp = "CATEGORY"
    elif h in {"all-i-want-is-plaid", "campus-crush", "come-home-to-me", "ice-queen", "my-first-rodeo", "small-town-girl", "do-what-makes-you"}: grp = "DROP"
    raw_title = html_lib.unescape(c["title"]).replace("| SYRN", "").strip()
    raw_desc = html_lib.unescape(re.sub(r"<[^>]+>", " ", c.get("body_html") or c.get("seo_description") or "")).strip()
    raw_seo_title = html_lib.unescape(c.get("seo_title") or raw_title).replace("| SYRN", "").replace("– SYRN", "").strip()
    raw_seo_desc = html_lib.unescape(c.get("seo_description") or raw_desc).strip()
    raw_img = PORTRAIT_COLL_OVERRIDES.get(h) or (c.get("image") or {}).get("src")
    collections_out.append({
        "handle": h,
        "sourceShopifyId": str(c.get("id")),
        "title": raw_title,
        "description": raw_desc,
        "descriptionHtml": c.get("body_html") or "",
        "imageUrl": raw_img,
        "seoTitle": raw_seo_title,
        "seoDescription": raw_seo_desc,
        "collectionGroup": grp,
        "isFeatured": h in {"seductress", "romantic", "comfy", "playful", "bridal-edit", "date-night", "all-nudes", "bestsellers", "new-arrivals"},
        "displayOrder": idx,
    })

# Clean pages, FAQ, Size Guides, Policies & Campaign Banners
def strip_scripts_styles(html: str) -> str:
    return re.sub(r"<(script|style|noscript)[^>]*>.*?</\1>", "", html, flags=re.S | re.I)

def dedupe_urls(urls):
    seen = {}
    for u in urls:
        clean = u.split("?")[0]
        if clean not in seen:
            seen[clean] = u.split("&width=")[0]
    return list(seen.values())

faq_json = {}
faq_html = pages_data.get("page_faq", {}).get("main_html", "")
for blk in re.findall(r"<script[^>]*>(.*?)</script>", faq_html, re.S):
    if '"question"' in blk and '"answer"' in blk:
        try:
            parsed = json.loads(blk.strip())
            if isinstance(parsed, dict):
                faq_json = parsed
                break
        except Exception:
            pass

size_tables = re.findall(r"<table[^>]*>.*?</table>", strip_scripts_styles(pages_data.get("page_size_guide", {}).get("main_html", "")), re.S | re.I)

home_media = dedupe_urls(pages_data.get("home", {}).get("media_urls", []))
home_videos = [u for u in home_media if ".mp4" in u]
camp_0 = dedupe_urls(pages_data.get("campaign_0_forever-the-seductress-syrn-campaign-archive", {}).get("media_urls", []))
camp_1 = dedupe_urls(pages_data.get("campaign_1_somewhere-only-we-know-syrn-campaign-archive", {}).get("media_urls", []))
camp_3 = dedupe_urls(pages_data.get("campaign_3_do-what-makes-you-naked-syrn-campaign-archive", {}).get("media_urls", []))
camp_5 = dedupe_urls(pages_data.get("campaign_5_my-first-rodeo-syrn-campaign-archive", {}).get("media_urls", []))

def pick_pair(urls, desk_sub, mob_sub, fallback):
    d = next((u for u in urls if desk_sub in u), fallback)
    m = next((u for u in urls if mob_sub in u), d)
    return d, m

hero_desk, hero_mob = pick_pair(camp_1, "hero-d", "hero-m", "https://syrn.com/cdn/shop/files/Fallback_Static_Syd_1_1_1.png?v=1797028302")
ed_desk, ed_mob = pick_pair(camp_0, "hero-d", "hero-m", hero_desk)
story_desk, story_mob = pick_pair(camp_3, "hero-d", "hero-m", hero_desk)
rodeo_desk, rodeo_mob = pick_pair(camp_5, "hero-d", "hero-m", hero_desk)

social_tiles = [
    "https://syrn.com/cdn/shop/files/archive-2601-fts-s01-m-shot04-1380.jpg?v=1797049924",
    "https://syrn.com/cdn/shop/files/archive-2602-sowtk-s01-m-shot02-046.jpg?v=1797049947",
    "https://syrn.com/cdn/shop/files/archive-2603-msnack-s01a-card-shot02-0157.jpg?v=1797049970",
    "https://syrn.com/cdn/shop/files/archive-2603-dwmyn-s01-m-shot01-00731.jpg?v=1797049993",
    "https://syrn.com/cdn/shop/files/archive-2603-spring-s01-m-shot02-0575.jpg?v=1797050000",
    "https://syrn.com/cdn/shop/files/archive-2605-chtm-s03a-card-film-16460021.jpg?v=1797086867",
]

hero_poster_desk = "https://syrn.com/cdn/shop/files/preview_images/83f7aba078a740e9bdeedb553d1bc3ad.thumbnail.0000000000.jpg?v=1797024131&width=3840"
hero_poster_mob = "https://syrn.com/cdn/shop/files/preview_images/b163fcbcda7d4cfbb97306a85e353350.thumbnail.0000000000.jpg?v=1797024266&width=2160"
hero_video_desk = next((u for u in home_videos if "83f7aba078a740e9bdeedb553d1bc3ad" in u), home_videos[0] if home_videos else None)
hero_video_mob = next((u for u in home_videos if "b163fcbcda7d4cfbb97306a85e353350" in u), hero_video_desk)

site_content = {
    "banners": [
        {
            "slot": "HERO",
            "title": "Intimates Shaped for Presence",
            "subtitle": "Architectural lift, featherweight French-inspired lace, and engineered comfort across 44 bespoke sizes.",
            "eyebrow": "AUTUMN / WINTER ATELIER EDITION",
            "ctaLabel": "Shop Collection",
            "ctaHref": "/collections/seductress",
            "secondaryLabel": "Discover More",
            "secondaryHref": "/pages/about-us",
            "desktopImgUrl": hero_poster_desk,
            "mobileImgUrl": hero_poster_mob,
            "videoUrl": hero_video_desk,
            "position": 0,
        },
        {
            "slot": "HERO_MOBILE_VIDEO",
            "title": "Campaign Mobile Film",
            "subtitle": None,
            "eyebrow": None,
            "ctaLabel": None,
            "ctaHref": None,
            "secondaryLabel": None,
            "secondaryHref": None,
            "desktopImgUrl": hero_poster_mob,
            "mobileImgUrl": hero_poster_mob,
            "videoUrl": hero_video_mob,
            "position": 0,
        },
        {
            "slot": "EDITORIAL_CAMPAIGN",
            "title": "Forever the Seductress",
            "subtitle": "Sheer sculpted tulle, satin-encased slings, and luminous peony lace built to honor every curve.",
            "eyebrow": "THE CAMPAIGN",
            "ctaLabel": "Explore Seductress",
            "ctaHref": "/collections/seductress",
            "secondaryLabel": "View Matching Sets",
            "secondaryHref": "/collections/sets",
            "desktopImgUrl": ed_desk,
            "mobileImgUrl": ed_mob,
            "videoUrl": home_videos[1] if len(home_videos) > 1 else None,
            "position": 0,
        },
        {
            "slot": "BRAND_STORY",
            "title": "Four Moods. Forty-Four Sizes.",
            "subtitle": "Founded by Sydney Sweeney, SYRN unites editorial fantasy with technical lingerie engineering—from wire-free modal mornings to sculpted satin evenings.",
            "eyebrow": "OUR DESIGN PHILOSOPHY",
            "ctaLabel": "Read Our Story",
            "ctaHref": "/pages/about-us",
            "secondaryLabel": "Explore Size Guide",
            "secondaryHref": "/pages/size-guide",
            "desktopImgUrl": story_desk,
            "mobileImgUrl": story_mob,
            "videoUrl": None,
            "position": 0,
        },
        {
            "slot": "PROMO_FEATURE",
            "title": "Do What Makes You Feel Iconic",
            "subtitle": "Discover effortless everyday silhouettes and playful seasonal drops crafted in breathable second-skin fabrics.",
            "eyebrow": "CURATED CAPSULES",
            "ctaLabel": "Shop Comfy",
            "ctaHref": "/collections/comfy",
            "secondaryLabel": "Shop Playful",
            "secondaryHref": "/collections/playful",
            "desktopImgUrl": rodeo_desk,
            "mobileImgUrl": rodeo_mob,
            "videoUrl": None,
            "position": 0,
        },
    ] + [
        {
            "slot": "SOCIAL_GALLERY",
            "title": f"SYRN Lookbook {i + 1}",
            "subtitle": "@syrn",
            "eyebrow": "IN THE FRAME",
            "ctaLabel": "Shop Look",
            "ctaHref": "/collections/bestsellers",
            "desktopImgUrl": img_u,
            "mobileImgUrl": img_u,
            "position": i,
        }
        for i, img_u in enumerate(social_tiles)
    ],
    "pages": {
        "about-us": {
            "title": "About SYRN",
            "seoTitle": "About SYRN — Craftsmanship, Fit & Philosophy | syrnstyle.shop",
            "seoDescription": "Founded by Sydney Sweeney, SYRN crafts modern luxury lingerie across 44 bra sizes and four signature aesthetics: Comfy, Romantic, Seductress, and Playful.",
            "images": [story_desk, ed_desk, hero_desk, rodeo_desk],
        },
        "faq": {
            "title": "Frequently Asked Questions",
            "seoTitle": "FAQ — Sizing, Care, Shipping & Returns | SYRN",
            "seoDescription": "Answers to common questions about SYRN bra sizing, delicate garment care, shipping timelines, and 30-day returns.",
            "categories": faq_json,
        },
        "size-guide": {
            "title": "Size & Fit Guide",
            "seoTitle": "Size & Fit Guide — 44 Bra Sizes & Apparel Charts | SYRN",
            "seoDescription": "Find your ideal SYRN fit across 30A–42DDD/F bras, DD+/DDD+ bralettes, panties, and loungewear.",
            "tablesHtml": size_tables,
        },
        "shipping-policy": {
            "title": "Shipping Policy",
            "seoTitle": "Shipping Policy | SYRN",
            "seoDescription": "Complimentary US standard shipping on orders over $75. Order processing within 1–2 business days.",
            "contentHtml": strip_scripts_styles(pages_data.get("policy_shipping", {}).get("main_html", "")),
        },
        "returns": {
            "title": "Returns & Exchanges",
            "seoTitle": "Returns & Exchanges Policy | SYRN",
            "seoDescription": "Eligible returns and size exchanges accepted within 30 days of delivery.",
            "contentHtml": strip_scripts_styles(pages_data.get("policy_refund", {}).get("main_html", "")),
        },
        "privacy-policy": {
            "title": "Privacy Policy",
            "seoTitle": "Privacy Policy | SYRN",
            "seoDescription": "How SYRN collects, protects, and uses customer information.",
            "contentHtml": strip_scripts_styles(pages_data.get("policy_privacy", {}).get("main_html", "")),
        },
        "terms": {
            "title": "Terms of Service",
            "seoTitle": "Terms of Service | SYRN",
            "seoDescription": "Terms of service governing syrnstyle.shop purchases and site usage.",
            "contentHtml": strip_scripts_styles(pages_data.get("policy_terms", {}).get("main_html", "")),
        },
    },
}

with open(f"{OUT_DIR}/catalog.json", "w", encoding="utf-8") as f:
    json.dump({
        "sourceStats": source_stats,
        "collections": collections_out,
        "products": canonical_products,
        "relations": relations,
    }, f, ensure_ascii=False)

with open(f"{OUT_DIR}/media-manifest.json", "w", encoding="utf-8") as f:
    json.dump({
        "totalAssets": len(media_manifest),
        "totalImages": sum(1 for m in media_manifest if m["mediaType"] == "IMAGE"),
        "totalVideos": sum(1 for m in media_manifest if m["mediaType"] == "VIDEO"),
        "assets": media_manifest,
    }, f, ensure_ascii=False)

with open(f"{OUT_DIR}/site-content.json", "w", encoding="utf-8") as f:
    json.dump(site_content, f, ensure_ascii=False)

if csv_rows:
    with open(f"{OUT_DIR}/catalog.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(csv_rows[0].keys()))
        writer.writeheader()
        writer.writerows(csv_rows)

print("MIGRATION BUNDLE BUILT:")
print("  Source stats:", source_stats)
print("  Canonical products:", len(canonical_products))
print("  Total variants:", sum(len(p["variants"]) for p in canonical_products))
print("  Total media assets:", len(media_manifest), "(images:", source_stats["sourceImages"], "videos:", source_stats["sourceVideos"], ")")
print("  Collections:", len(collections_out))
print("  Related product links:", len(relations))
