# Olympus / OM System firmware delivery system

## Update service

```
https://fw01.om-digitalsolutions.net/ww_inform/fcache.do
```

A client sends an XML request identifying the device:

```
<hard_code> = <maker><kind><model>000000000
```

The XML reply gives the model ID, version, filename, file size, changelog link and a download link. When no file is offered, the version reads `1000`, which should not be taken as a real release.

### The request

The service is an HTTP POST endpoint (a Java Struts application, per the write-up below). The official updater sends:

- header `Content-Type: text/xml; Charset=UTF-8`
- header `User-Agent: Olympus`
- an XML body like this one (shortened; the language list is repeated in full in the original, and the `time`, `mac_address` and `serial_no` values are placeholders):

```
<?xml version="1.0"?>
<firmware_demand>
  <revision>0001</revision>
  <mac_address>00-00-00-00-80-D6</mac_address>
  <time>20101107025813</time>
  <language>ENU</language>
  <application>FWUT</application>
  <type>0000</type>
  <version>00005000</version>
  <os>WIN</os>
  <country_code>0001</country_code>
  <hardwares>
    <firmup_mode>0</firmup_mode>
    <hardware_info>
      <hard_code>OLYE143000000000</hard_code>
      <firmware_version>00001000</firmware_version>
      <serial_no>V5PF30000</serial_no>
      <default_languages><code>JPN</code><code>ENU</code> … </default_languages>
    </hardware_info>
  </hardwares>
</firmware_demand>
```

- `hard_code` is the 16-character device code described above (`OLYE143000000000` is `OLY` + `E` + `143`, the OM-1).
- `firmware_version` is eight digits, the version the camera reports (`00001000` is 1.0). Sending 1.0 makes the server answer with whatever it currently offers for that model.
- `<version>` appears to be the updater program's own version (`00001200` in an old example, `00005000` in a 2024 one); the source does not say.
- `<hardwares>` can hold several `<hardware_info>` entries, so one request can ask about many models. The source's 2024 example asks about four (`E143`, `E134`, `E139`, `E074`). Only the first entry carries the `<default_languages>` list. The source's older example also has a second entry with `hard_code` `__OL102100000000`, which it does not explain.
- The reply is XML and has to be parsed by the client.

A command-line version from the same source (used after 1 April 2024), with the request saved as `all.xml`:

```
curl --ssl-no-revoke --user-agent "Olympus" --header "Content-Type: text/xml; Charset=UTF-8" --data "@all.xml" https://fw01.om-digitalsolutions.net/ww_inform/fcache.do --output all_do.xml
```

Before the move to `om-digitalsolutions.net`, the server accepted the same request at three paths on `fw01.olympus-imaging.com` (`/ww_inform/fcache.do`, `/ww_inform/firmware2.do`, and `/ww_inform/firmware.do`, which the source says exists but did not work). Whether the old host or the two other paths still respond is unconfirmed here. This project only queries `fcache.do` on the current host.

## Filenames

```
<maker>_<kind>_<model>_<version>_<field1>_<field2>.BIN
```

| Part | Format | Meaning |
|---|---|---|
| `maker` | `OLY`, `SAN`, `PRE` | Maker code; appears to follow the camera's main processor (see below) |
| `kind` | one letter, `E` or `G` in the files seen | Hardware kind; `L` and `F` are possible values for other hardware (see below) |
| `model` | 3 digits | Model number |
| `version` | 4 digits | Firmware version (`1300` appears to mean 1.3) |
| `field1`, `field2` | 4 characters each | Purpose unknown, often `0000` |

Irregularities seen in the download test:

- **`G` files from `E` requests:** E-510, E-3 and E-520 were requested with kind `E` and returned `OLY_G_…` filenames.
- **Version mismatch:** for the SP-600 UZ, the reply says `1100` but the filename says `1101`.
- **Double dot:** the VR-310 filename ends in `..bin`.
- **Extension case:** both `.BIN` and `.bin` occur.

For cameras, the **model ID** used in paths is usually the model number followed by `0`. Lens IDs do not follow this rule.

## Download links

### Current, issued by the update service

```
https://dl01.om-digitalsolutions.net/OMDS/FIRMWARES/<folder>/<model ID>/<filename>?Expires=…&Signature=…&Key-Pair-Id=…
```

The query string signs the link and limits how long it works.

### Older, by folder

```
http://dl01.olympus-imaging.com/OLYMPUS_MASTER/FIRMWARES/<folder>/<model ID>/<filename>
```

### Older, by maker (seen in a web archive for `SAN`)

```
http://dl01.olympus-imaging.com/OLYMPUS_MASTER/FIRMWARES/<maker>/<filename>
```

Old links of both layouts were posted in the CHDK forum thread "Olympus FW analysis" (June 2008). The by-maker layout appears there for `PRE_E_001` to `PRE_E_006` (`/PRE/`), and later `PRE` models such as `PRE_E_007` use the by-folder layout (`0007/0070/`). The poster marked the `PRE_E_004` and `PRE_E_005` links (labelled FE-150 and FE-160) as broken. Whether either older layout is still live is unconfirmed.

## Folders

| Folder | Contents | Associated maker code | Model IDs |
|---|---|---|---|
| `0001` | Mainly interchangeable-lens bodies and `OLY` compacts | `OLY` | Usually end in `0` |
| `0002` | Compact and bridge cameras | `SAN` | Usually end in `0` |
| `0003` | Four Thirds (ZUIKO DIGITAL) lenses and accessories | Unknown | Start with `0` |
| `0004` | Micro Four Thirds (M.ZUIKO DIGITAL) lenses | Unknown | Start with `1` |
| `0005` | One entry indexed (FE-200) | Unknown | `0020` |
| `0007` | Compact cameras | `PRE` | Usually end in `0` |

The maker code pairings rest on a few examples and may have exceptions.

### What the maker and kind codes may mean

Based on CHDK forum threads ("Olympus FW analysis" and "Olympus e/mju/stylus series FW analysis") and the Photo-parts site, read on 6 December 2026. The project owner's reading is that the maker code names the maker of the camera's processor:

| Code | Processor family | Evidence |
|---|---|---|
| `OLY` | Panasonic MN103 (AM33 core) | A thread poster says the `OLY_E_…` e/mju/stylus firmware is Panasonic AM33 code. Photo-parts lists an MN103 chip for the E-520. |
| `SAN` | Sanyo (SX and EV series) | The threads do not mention `SAN`. Photo-parts lists Sanyo chips for the FE-130, FE-370, SP-570UZ and XZ-2, all `SAN` here. |
| `PRE` | Zoran (ZR36xxx) | A thread poster ties the FE 2xx and 3xx series, including `PRE_E_008` (FE-210), to a Zoran-based design. Photo-parts lists ZR36 chips for the FE-210, FE-220, FE-310, T-100 and VR-310. |

Neither the threads nor this document confirm that the letters stand for those companies. An exception candidate: Photo-parts shows a Zoran-numbered chip next to a Panasonic one for the XZ-1, which is `OLY`.

**Kind.** In the e/mju/stylus thread (reply #30, 9 April 2009), a poster examining the E-1, E-500 and E-3 firmware found `F???????BIN` and `L???????BIN` names next to the firmware download functions and wrote that "these functions are for flash/strobe and lens update". Reading the names as `F` for flashguns and `L` for lenses is therefore the poster's interpretation, supported but not confirmed; the poster also guessed that the names might be used for card updates. A separate reply notes that block type `OL` marks lens firmware. None of this has been tested against the update service.

The same thread (reply #38) says some Olympus cameras "with sanyo based processors", the SP and some FE models, can update firmware without Olympus Master, and describes card-update steps using a `dcolymp` folder.

**Lenses.** Maker and kind remain unverified. `OLY` with kind `L` is the simplest guess; `SIG` and `TAM` are unverified candidates for third-party designs.

### `0003` and `0004`: lenses

Model IDs are four digits, and the last digit is not necessarily `0`.

- **`0003`:** IDs from the `0000`–`0999` range
- **`0004`:** IDs from the `1000`–`1999` range, for example `1019` for the 12-40mm f/2.8. The official page also links `0004/0035` (14-54mm II) and `0004/0010` (EC-20), outside that range; the scan found both IDs under `0003`.

The split by lens system rests on the names in the indexed entries; `0003` also includes the EC-20 teleconverter. How lenses are identified to the update service, and how their filenames are built, is also unknown.

## Index and download test (5 December 2026)

| Folder | Indexed models | Information pages | Downloadable | Not downloadable | Not tested |
|---|---|---|---|---|---|
| `0001` | 76 | 187 | 64 | 12 | 0 |
| `0002` | 33 | 44 | 15 | 18 | 0 |
| `0003` | 20 | 32 | 0 | 0 | 20 |
| `0004` | 25 | 44 | 0 | 0 | 25 |
| `0005` | 1 | 2 | 0 | 0 | 1 |
| `0007` | 20 | 21 | 18 | 2 | 0 |
| **Total** | **175** | **330** | **97** | **32** | **46** |

- **Method:** each model was requested from the update service, then the first 1 KB of the offered file was fetched and the reported size compared. Whole files were not downloaded.
- **Failures:** in all 32 cases the service offered no file. This does not prove that no file exists, since the request code may be wrong. The E-420 stands out: its neighbours, E-410 and E-520, both download.
- **Not tested:** the maker and kind for `0003`, `0004` and `0005` are unknown.
- **Counted as indexed:** OM-1 Mark II, OM-3, OM-5 Mark II, TG-4 and TG-7 are included in the `0001` counts, and as downloadable. Their firmware was downloadable after later testing with the download tool. The scan did not find their changelogs: the first three use `/dslr/` links, the TG-7 a `/compact/` link, and the scan missed the TG-4 because its latest information page is `index20a`. The information page count includes one page each that the official site links for them: the TG-4's `index20a`, the OM-1 Mark II's `index03a`, the OM-3's `index01a`, the OM-5 Mark II's `index01a` and the TG-7's `index01a`. Earlier pages for these models, if any, are not counted.
- **Counting:** an information page is not the same as a firmware release.

### Cameras with downloadable firmware

Counted as rows in the model tables below (one firmware code each, except FE-200, whose code is unknown). A row can cover several camera names, and some names have two rows.

| Source | Rows |
|---|---|
| Official, passed a download test | 98 |
| Unofficial mirror only (¶) | 6 |
| **Total with a downloadable file** | **104** |
| No file found | 36 |
| Not tested | 19 |
| **All rows** | **159** |

Without the mirror, the total is 98. The five models added after the first test (TG-4, TG-7, OM-1 Mark II, OM-3 and OM-5 Mark II) were downloaded with the downloader tool on 6 December 2026. The SP-560UZ (`SAN:E355`, model ID 3550, folder 0002) was found afterwards: the project author typed it into the downloader on 8 December 2026 and the server answered with version 3.1 and `SAN_E_355_3100_0000_0000.BIN`.

**Mirror caveat:** `OLY_E_012_1501_0000_0000.BIN` (E-300) showed as 46.27 MB, against 7.2–7.3 MB for the E-400 and E-500 files. That is the displayed size of the official A01 file (`OLY_E_117`, 46,268,416 bytes). Treat it as suspect until verified.

## Changelog links

### By folder

```
https://dl01.om-digitalsolutions.net/ww/ud2/<language>/<folder>/<model ID>/index<NN>a.html
```

### By product category

```
https://dl01.om-digitalsolutions.net/<dslr|compact|lens>/<model ID>/v<version>/<language>/index<NN>a.html
```

Two lens links add a hardware suffix to the ID, as in `1016_hw0001` and `1035_hw0001`.

`<language>` is a code such as `ENU`. `NN` often follows the version (`13` for 1.3), but not always: the E-M5 is at version 2.3, while its highest by-folder page found is `07`.

A changelog page being online doesn't mean the firmware is still offered.

## Models by series

**Download** shows the result of the test above: `Yes` means downloadable, `No` means no file was offered, and — means not tested. `Mirror ¶` means a file for the model was downloaded from the [unofficial mirror](https://ofu.infinityfreeapp.com/), not from OM's servers; it has not been checked against an official copy, and for these rows **Firmware filename** is the mirror's. A § marks a status set by the project author rather than by a test: only the Stylus 830 (`No §`) is left. A listed information page does not mean the firmware is still offered.

Where Download is `Yes`, **Version** is the one reported by the update service. Otherwise it comes from a PDF export of the community spreadsheet or from the changelog scan, and may be out of date. A version marked * is inferred from the information page number (`index13a` read as 1.3) and has not been confirmed. **Firmware filename** is the name of the file as downloaded in that test; — means no downloaded filename is on record. **Information page** links go to a page listing changes version by version where one was found, and otherwise to the newest `index<NN>a` page found as of 5 December 2026. A † marks a link that the spreadsheet export did not include and that was filled in from the changelog scan. A ‡ marks a firmware filename taken from an old `olympus-imaging.com` link in the CHDK forum thread above, labelled with the model names the poster used; those rows were not indexed or tested here, so Download is —, the version is read from the filename (`1300` is 1.3, marked *), and no information page is known. Seven models (`OLY_E031`, `E043`, `E064`, `E066`, `E067`, `E072` and `E073`) come from a 2010 XML list of model IDs and names found by the project author (`oly_models_body.xml`), not from the survey. They were not indexed, so they have no information page, and the project author found that none of them could be downloaded (shown as `No`). Ten more `OLY` models (`E001` to `E007`, `E013`, `E014` and `E017`) come from old Olympus service manuals supplied by the project author; they were not indexed or tested, so Download is `—` and there is no information page.

The spreadsheet states that direct firmware downloads stopped being available on 20 December 2025. The update service still issued working links in the test above.

Within each series, models are listed in order of release year, then by model number. **Year** is the year the model was first announced or marketed. Where the year could be checked against press coverage (Olympus or OM System press releases as reported by dpreview, Imaging Resource, PetaPixel and similar outlets) it was; the rest comes from [Camera-wiki](https://camera-wiki.org/wiki/Olympus) and the "Olympus Cameras with Photo Samples" list, which agreed wherever both had the model. — means no year was found (TG-2 Limited, the TG-5 Kouichirou Edition and FE-330), and those rows are placed by model number. Years do not always follow model numbers: for example the μ840 (`OLY_E052`) was announced in January 2008, after several higher-numbered models. Lens and accessory tables are not dated or reordered.

### Reading the "Maker and model" column

`OLY_E097` means maker `OLY`, kind `E`, model `097`, matching the start of a firmware filename (written there as `OLY_E_097`). In the downloader, type `OLY:E097` or `SAN:E531`.

Most values were first inferred: the maker from the folder, and the model from the community spreadsheet's card filename or the model ID. Treat them as confirmed only where Download is `Yes`.

### OM-1 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| OM-1 Mark I | 2022 | 1.9 | Yes | `OLY_E_143_1900_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/dslr/1430/v1900/ENU/index09a.html) | `OLY_E143` |
| OM-1 Mark II | 2024 | 1.3 | Yes | `OLY_E_146_1300_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/dslr/1460/v1300/ENU/index03a.html) | `OLY_E146` |

### OM-3 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| OM-3 | 2025 | 1.1 | Yes | `OLY_E_147_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/dslr/1470/v1100/ENU/index01a.html) | `OLY_E147` |

### OM-5 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| OM-5 Mark I | 2022 | 1.2 | Yes | `OLY_E_144_1200_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/dslr/1440/v1200/ENU/index02a.html) | `OLY_E144` |
| OM-5 Mark II | 2025 | 1.1 | Yes | `OLY_E_148_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/dslr/1480/v1100/ENU/index01a.html) | `OLY_E148` |

### E-M1 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-M1 Mark I | 2013 | 4.6 | Yes | `OLY_E_109_4600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1090/index46a.html) | `OLY_E109` |
| E-M1 Mark II | 2016 | 3.7 | Yes | `OLY_E_125_3700_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1250/index37a.html) | `OLY_E125` |
| E-M1X | 2019 | 2.4 | Yes | `OLY_E_134_2400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1340/index24a.html) | `OLY_E134` |
| E-M1 Mark III | 2020 | 1.6 | Yes | `OLY_E_139_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1390/index06a.html) | `OLY_E139` |

### E-M5 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-M5 Mark I | 2012 | 2.3 | Yes | `OLY_E_097_2300_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0970/index23a.html) | `OLY_E097` |
| E-M5 Mark II | 2015 | 4.1 | Yes | `OLY_E_118_4100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1180/index41a.html) | `OLY_E118` |
| E-M5 Mark III | 2019 | 1.7 | Yes | `OLY_E_137_1700_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1370/index07a.html) | `OLY_E137` |

### E-M10 Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-M10 Mark I | 2014 | 1.4 | Yes | `OLY_E_113_1400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1130/index04a.html) | `OLY_E113` |
| E-M10 Mark II | 2015 | 1.4 | Yes | `OLY_E_120_1400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1200/index04a.html) | `OLY_E120` |
| E-M10 Mark III | 2017 | 1.2 | Yes | `OLY_E_130_1200_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1300/index02a.html) | `OLY_E130` |
| E-M10 Mark IV | 2020 | 1.1 | Yes | `OLY_E_140_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1400/index01a.html) | `OLY_E140` |

### PEN

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-P1 | 2009 | 1.4 | Yes | `OLY_E_068_1402_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/ep1.html) | `OLY_E068` |
| E-P2 | 2009 | 1.3 | Yes | `OLY_E_070_1302_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/pen/ep2.html) | `OLY_E070` |
| E-P3 | 2011 | 1.6 | Yes | `OLY_E_085_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0850/index06a.html) | `OLY_E085` |
| E-P5 | 2013 | 1.8 | Yes | `OLY_E_108_1800_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1080/index08a.html) | `OLY_E108` |
| PEN-F | 2016 | 3.1 | Yes | `OLY_E_122_3101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1220/index31a.html) | `OLY_E122` |
| E-P7 | 2021 | 1.1 | Yes | `OLY_E_142_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1420/index01a.html) | `OLY_E142` |

### PEN Lite

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-PL1 | 2010 | 1.3 | Yes | `OLY_E_074_1302_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/pen/epl1.html) | `OLY_E074` |
| E-PL1s | 2010 | 1.2 | Yes | `OLY_E_088_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0880/index02a.html) † | `OLY_E088` |
| E-PL2 | 2011 | 1.4 | Yes | `OLY_E_081_1402_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/pen/epl2.html) | `OLY_E081` |
| E-PL3 | 2011 | 1.6 | Yes | `OLY_E_086_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0860/index06a.html) | `OLY_E086` |
| E-PL5 | 2012 | 1.6 | Yes | `OLY_E_100_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1000/index06a.html) | `OLY_E100` |
| E-PL6 | 2013 | 1.4 | Yes | `OLY_E_112_1400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1120/index04a.html) | `OLY_E112` |
| E-PL7 | 2014 | 1.4 | Yes | `OLY_E_115_1400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1150/index04a.html) | `OLY_E115` |
| E-PL8 | 2016 | 1.1 | Yes | `OLY_E_126_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1260/index01a.html) | `OLY_E126` |
| E-PL9 | 2018 | 1.1 | Yes | `OLY_E_133_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1330/index01a.html) | `OLY_E133` |

### PEN Mini

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-PM1 | 2011 | 1.6 | Yes | `OLY_E_087_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0870/index06a.html) | `OLY_E087` |
| E-PM2 | 2012 | 1.6 | Yes | `OLY_E_101_1600_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1010/index06a.html) | `OLY_E101` |

### AIR

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| AIR A01 | 2015 | 1.4 | Yes | `OLY_E_117_1400_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1170/index04a.html) | `OLY_E117` |

### E System DSLR

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-300 | 2004 | 1.5 | Mirror ¶ | `OLY_E_012_1501_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e300.html) | `OLY_E012` |
| E-500 | 2005 | 1.3 | Mirror ¶ | `OLY_E_035_1303_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e500.html) | `OLY_E035` |
| E-330 | 2006 | 1.3 | Mirror ¶ | `OLY_E_036_1301_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e330.html) | `OLY_E036` |
| E-400 | 2006 | 1.2 | Mirror ¶ | `OLY_G_040_1202_0001_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0400/index02a.html) † | `OLY_G040` |
| E-510 | 2007 | 1.3 | Yes | `OLY_G_041_1300_0001_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e510.html) | `OLY_E041` |
| E-3 | 2007 | 1.4 | Yes | `OLY_G_042_1400_0001_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e3.html) | `OLY_E042` |
| E-410 | 2007 | 1.3 | Yes | `OLY_E_048_1301_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e410.html) | `OLY_E048` |
| E-420 | 2008 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0580/index01a.html) | `OLY_E058` |
| E-520 | 2008 | 1.1 | Yes | `OLY_G_059_1101_0001_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0590/index01a.html) | `OLY_E059` |
| E-30 | 2008 | 1.1 | Yes | `OLY_E_060_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0600/index01a.html) | `OLY_E060` |
| E-620 | 2009 | — | No | — |  | `OLY_E064` |
| E-600 | — | — | No | — |  | `OLY_E073` |
| E-5 | 2010 | 1.3 | Yes | `OLY_E_079_1300_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/e5.html) | `OLY_E079` |

### μ / STYLUS

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| μ400 / STYLUS 400 | 2003 | — | — | — |  | `OLY_E006` |
| μ300 / STYLUS 300 | 2003 | — | — | — |  | `OLY_E007` |
| μ410 / STYLUS 410 | 2004 | — | — | — |  | `OLY_E017` |
| μ-mini DIGITAL / STYLUS V (Verve) | 2004 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0240/index01a.html) | `OLY_E024` |
| μ500 / μ40 / STYLUS 500 | 2004 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0280/index01a.html) | `OLY_E028` |
| μ-mini DIGITAL S / STYLUS VS (Verve S) | 2005 | — | No | — |  | `OLY_E031` |
| μ800 / STYLUS 800 | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0320/index02a.html) | `OLY_E032` |
| μ600 / STYLUS 600 | 2005 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0340/index01a.html) | `OLY_E034` |
| μ720SW / STYLUS 720SW | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0370/index01a.html) | `OLY_E037` |
| μ710 / μ700 / STYLUS 710 / STYLUS 700 | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0390/index01a.html) | `OLY_E039` |
| μ740 / μ750 / STYLUS 740 / STYLUS 750 | 2006 | — | No | — |  | `OLY_E043` |
| μ725SW / STYLUS 725SW | 2006 | 1.0 | Mirror ¶ | `OLY_E_044_1001_0000_0000.BIN` | — | `OLY_E044` |
| μ810 / STYLUS 810 | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3010/index01a.html) | `SAN_E301` |
| μ730 / STYLUS 730 | 2006 | 1.0* | — | `SAN_E_316_1000_0000_0000.BIN` ‡ | — | `SAN_E316` |
| μ770SW / STYLUS 770SW | 2007 | 1.1 | Yes | `OLY_E_045_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0450/index01a.html) † | `OLY_E045` |
| μ760 / STYLUS 760 | 2007 | 1.1 | Yes | `OLY_E_046_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0460/index01a.html) † | `OLY_E046` |
| μ780 / STYLUS 780 | 2007 | 1.1 | Yes | `OLY_E_047_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0470/index01a.html) † | `OLY_E047` |
| μ790SW / STYLUS 790SW | 2007 | 1.1 | Yes | `OLY_E_049_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0490/index01a.html) † | `OLY_E049` |
| μ795SW / STYLUS 795SW | 2007 | 1.0 | Mirror ¶ | `OLY_E_050_1004_0000_0000.BIN` | — | `OLY_E050` |
| μ830 / STYLUS 830 | 2007 | 1.0 | No § | — | — | `OLY_E051` |
| μ1200 / STYLUS 1200 | 2007 | 1.1 | Yes | `SAN_E_351_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3510/index01a.html) | `SAN_E351` |
| μ840 / STYLUS 840 | 2008 | 1.2 | Yes | `OLY_E_052_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0520/index02a.html) † | `OLY_E052` |
| μ1020 / STYLUS 1020 | 2008 | 1.2 | Yes | `OLY_E_053_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0530/index02a.html) † | `OLY_E053` |
| μ1010 / STYLUS 1010 | 2008 | 1.2 | Yes | `OLY_E_054_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0540/index02a.html) † | `OLY_E054` |
| μ1030SW / STYLUS 1030SW | 2008 | 1.2 | Yes | `OLY_E_055_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0550/index02a.html) † | `OLY_E055` |
| μ850SW / STYLUS 850SW | 2008 | 1.2 | Yes | `OLY_E_056_1202_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0560/index02a.html) † | `OLY_E056` |
| μ1050SW / STYLUS 1050SW | 2008 | 1.1 | Yes | `OLY_E_063_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0630/index01a.html) | `OLY_E063` |
| μ1060 / STYLUS 1060 | 2008 | 1.2 | Yes | `SAN_E_371_1200_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3710/index02a.html) | `SAN_E371` |
| μ1040 / STYLUS 1040 | 2008 | 1.1 | Yes | `SAN_E_377_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3770/index01a.html) | `SAN_E377` |
| μ TOUGH-6000 / STYLUS TOUGH-6000 | 2009 | 1.1 | Yes | `OLY_E_065_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0650/index01a.html) | `OLY_E065` |
| μ TOUGH-8000 / STYLUS TOUGH-8000 | 2009 | — | No | — |  | `OLY_E066` |
| μ9000 / STYLUS 9000 | 2009 | — | No | — |  | `OLY_E067` |
| μ TOUGH-6010 / STYLUS TOUGH-6010 | 2009 | — | No | — |  | `OLY_E072` |
| μ7000 / STYLUS 7000 | 2009 | 1.1 | Yes | `SAN_E_392_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3920/index01a.html) | `SAN_E392` |
| µ TOUGH-6020 / STYLUS TOUGH-6020 | 2010 | 1.1 | Yes | `OLY_E_076_1106_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0760/index01a.html) | `OLY_E076` |
| µ TOUGH-8010 / STYLUS TOUGH-8010 | 2010 | 1.1 | Yes | `OLY_E_077_1106_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0770/index01a.html) | `OLY_E077` |

### Tough (TG)

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| TG-310 | 2011 | 1.1 | Yes | `OLY_E_082_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0820/index01a.html) | `OLY_E082` |
| TG-1 | 2012 | 1.1 | Yes | `OLY_E_095_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0950/index01a.html) | `OLY_E095` |
| TG-2 | 2013 | 1.1 | Yes | `OLY_E_106_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1060/index01a.html) | `OLY_E106` |
| TG-630 | 2013 | 1.1 | Yes | `OLY_E_107_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1070/index01a.html) | `OLY_E107` |
| TG-2 Limited | — | 1.1 | Yes | `OLY_E_110_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1100/index01a.html) | `OLY_E110` |
| TG-4 | 2015 | 2.0 | Yes | `OLY_E_121_2000_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1210/index20a.html) | `OLY_E121` |
| TG-Tracker | 2016 | 1.2 | Yes | `SAN_E_590_1200_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/5900/index02a.html) | `SAN_E590` |
| TG-5 | 2017 | 1.1 | Yes | `OLY_E_129_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1290/index01a.html) | `OLY_E129` |
| TG-5 工一郎 (Kouichirou Edition) | — | 1.3 | Yes | `OLY_E_132_1300_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1320/index03a.html) | `OLY_E132` |
| TG-7 | 2023 | 1.1 | Yes | `OLY_E_145_1103_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/compact/1450/v1100/ENU/index01a.html) | `OLY_E145` |

### XZ Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| XZ-1 | 2011 | 1.5 | Yes | `OLY_E_071_1502_0000_0000.BIN` | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/xz1/xz1.html) | `OLY_E071` |
| XZ-2 | 2012 | 1.3 | Yes | `SAN_E_531_1300_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/5310/index03a.html) | `SAN_E531` |
| XZ-10 | 2013 | 1.1 | Yes | `SAN_E_546_1101_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/5460/index01a.html) | `SAN_E546` |

### STYLUS Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| STYLUS 1 | 2013 | 2.0 | Yes | `OLY_E_111_2004_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/1110/index20a.html) | `OLY_E111` |

### SZ Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| SZ-20 | 2011 | 1.1 | Yes | `SAN_E_494_1100_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/4940/index01a.html) | `SAN_E494` |
| SZ-14 | 2012 | 1.1 | Yes | `SAN_E_519_1100_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/5190/index01a.html) | `SAN_E519` |
| SZ-12 | 2012 | 1.1 | Yes | `SAN_E_541_1100_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/5410/index01a.html) | `SAN_E541` |

### SP Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| SP-700 | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2660/index02a.html) | `SAN_E266` |
| SP-500UZ | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2670/index02a.html) | `SAN_E267` |
| SP-350 / SP-310 | 2005 | 1.4* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2680/index04a.html) | `SAN_E268` |
| SP-350 / SP-310 | 2005 | 1.4* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2690/index04a.html) | `SAN_E269` |
| SP-320 | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3180/index01a.html) | `SAN_E318` |
| SP-510UZ | 2006 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3220/index02a.html) | `SAN_E322` |
| SP-550UZ | 2007 | 1.1 | Yes | `SAN_E_321_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3210/index01a.html) | `SAN_E321` |
| SP-560UZ | 2007 | 3.1 | Yes | `SAN_E_355_3100_0000_0000.BIN` | — | `SAN_E355` |
| SP-570UZ | 2008 | 1.1 | Yes | `SAN_E_364_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3640/index01a.html) | `SAN_E364` |
| SP-565UZ | 2008 | 1.1 | Yes | `SAN_E_374_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3740/index01a.html) | `SAN_E374` |
| SP-600 UZ | 2010 | 1.1 | Yes | `SAN_E_432_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/4320/index01a.html) | `SAN_E432` |

### FE / X / C Series

> **Rebrands.** OM's servers serve this firmware under the name the update service identifies (FE here). The same camera sold as an X-series model (or under another rebrand) has not been tested, and a file pulled from the servers may not install on it. Rebranded names come from the [Camera-wiki list of Olympus cameras](https://camera-wiki.org/wiki/Olympus), not from OM's servers.

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| FE-110 / X-705 / FE-100 / X-710 | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/0020/index02a.html) | `PRE_E002` |
| FE-110 / X-705 / FE-100 / X-710 | 2005 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/0030/index01a.html) | `PRE_E003` |
| FE-150 / X-730 | 2006 | 1.0* | — | `PRE_E_004_1001_0001_0000.BIN` ‡ | — | `PRE_E004` |
| FE-160 / X-735 | — | 1.0* | — | `PRE_E_005_1001_0001_0000.BIN` ‡ | — | `PRE_E005` |
| FE-115 / X-715 | 2006 | 1.0* | — | `PRE_E_006_1001_0000_0000.BIN` ‡ | — | `PRE_E006` |
| FE-170 / X-760 / C-505 | 2006 | 1.0* | — | `PRE_E_007_1005_0000_0000.BIN` ‡ | — | `PRE_E007` |
| FE-130 / X-720 / FE-140 / X-725 | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3100/index01a.html) | `SAN_E310` |
| FE-130 / X-720 / FE-140 / X-725 | 2006 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3110/index01a.html) | `SAN_E311` |
| FE-200 | 2006 | 1.2* | — | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0005/0020/index02a.html) | Unknown |
| FE-210 / X-775 | 2007 | 1.1 | Yes | `PRE_E_008_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/0080/index01a.html) | `PRE_E008` |
| FE-220 / X-785 | 2007 | 1.1 | Yes | `PRE_E_009_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/0090/index01a.html) | `PRE_E009` |
| FE-290 / X-825 | 2007 | 1.1 | Yes | `PRE_E_347_1101_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3470/index01a.html) | `PRE_E347` |
| FE-270 / X-815 / C-510 | 2007 | 1.1 | Yes | `PRE_E_352_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3520/index01a.html) | `PRE_E352` |
| FE-350 Wide | 2008 | 1.1 | Yes | `PRE_E_360_1104_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3600/index01a.html) | `PRE_E360` |
| FE-340 / X-855 / C-560 | 2008 | 1.0* | — | `SAN_E_362_1000_0000_0000.BIN` ‡ | — | `SAN_E362` |
| FE-320 / X-835 / C-540 | 2008 | 1.0* | — | `SAN_E_363_1001_0000_0000.BIN` ‡ | — | `SAN_E363` |
| FE-330 / X-845 / C-550 | — | 1.1 | Yes | `PRE_E_366_1104_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3660/index01a.html) | `PRE_E366` |
| FE-310 / X-840 / C-530 | 2008 | 1.1 | Yes | `PRE_E_368_1104_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3680/index01a.html) | `PRE_E368` |
| FE-370 / X-880 | 2008 | 1.2 | Yes | `SAN_E_372_1200_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/3720/index02a.html) | `SAN_E372` |
| FE-3010 / X-895 | 2009 | 1.1 | Yes | `PRE_E_385_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3850/index01a.html) | `PRE_E385` |
| FE-35 / X-30 | 2009 | 1.1 | Yes | `PRE_E_387_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3870/index01a.html) | `PRE_E387` |
| FE-25 / X-20 | 2009 | 1.1 | Yes | `PRE_E_397_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3970/index01a.html) | `PRE_E397` |
| FE-45 / X-40 | 2009 | 1.1 | Yes | `PRE_E_398_1102_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/3980/index01a.html) | `PRE_E398` |
| FE-4000 / X-920 / X-925 | 2009 | 1.1 | Yes | `PRE_E_410_1103_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4100/index01a.html) | `PRE_E410` |
| FE-47 / X-43 | 2010 | 1.1 | Yes | `PRE_E_424_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4240/index01a.html) | `PRE_E424` |
| FE-4020 / X-940 | 2010 | 1.1 | Yes | `PRE_E_438_1100_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4380/index01a.html) | `PRE_E438` |

### VR Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| VR-310 | 2011 | 1.1 | Yes | `PRE_E_482_1102_0000_0000..bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4820/index01a.html) | `PRE_E482` |
| VR-320 | 2011 | 1.1 | Yes | `PRE_E_484_1101_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4840/index01a.html) | `PRE_E484` |

### VH Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| VH-520 | 2013 | 1.1 | Yes | `PRE_E_556_1101_0000_0000.bin` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/5560/index01a.html) | `PRE_E556` |

### Camedia Series

> **Rebrands.** OM's servers serve this firmware under the name the update service identifies (for example C or D). The same camera sold as an X-series model (or under another rebrand) has not been tested, and a file pulled from the servers may not install on it. Rebranded names come from the [Camera-wiki list of Olympus cameras](https://camera-wiki.org/wiki/Olympus), not from OM's servers. The X-1 (`OLY_E005`) is a regional twin of the C-50 Zoom (`OLY_E004`): it came out in the same year (2002) but uses different firmware.

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| E-20 | 2001 | — | — | — |  | `OLY_E001` |
| C-2 Zoom / C-220 Zoom / D-520 Zoom | 2002 | — | — | — |  | `OLY_E002` |
| C-720 Ultra Zoom | 2002 | — | — | — |  | `OLY_E003` |
| C-50 Zoom / X-2 | 2002 | — | — | — |  | `OLY_E004` |
| X-1 | 2002 | — | — | — |  | `OLY_E005` |
| C-5000 Zoom | 2003 | — | — | — |  | `OLY_E013` |
| C-370 Zoom / D-535 Zoom / X-450 | 2004 | 1.3* | — | `PRE_E_001_1300_0000_0000.BIN` ‡ | — | `PRE_E001` |
| C-60 Zoom / X-3 | 2004 | — | — | — |  | `OLY_E014` |
| C-470 Zoom / D-590 Zoom / X-500 | 2004 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0001/0260/index01a.html) | `OLY_E026` |
| C-70 Zoom / C-7000 Zoom | 2004 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2280/index01a.html) | `SAN_E228` |
| AZ-2 Zoom | 2004 | 1.1* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2380/index01a.html) | `SAN_E238` |
| C-7070 WideZoom | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2270/index02a.html) | `SAN_E227` |
| C-500 Zoom / D-595 Zoom | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2350/index02a.html) | `SAN_E235` |
| C-480 Zoom / D-545 Zoom / X-550 | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2360/index02a.html) | `SAN_E236` |
| C-55 Zoom / C-5500 Zoom | 2005 | 1.2* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2500/index02a.html) | `SAN_E250` |

### IR Series

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| IR-500 | 2004 | 1.3* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2290/index03a.html) | `SAN_E229` |
| IR-500 | 2004 | 1.3* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2510/index03a.html) | `SAN_E251` |
| IR-300 | 2005 | 1.3* | No | — | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0002/2430/index03a.html) | `SAN_E243` |

### Other models

| Model | Year | Version | Download | Firmware filename | Information page | Maker and model |
|---|---|---|---|---|---|---|
| T-100 | 2010 | 1.2 | Yes | `PRE_E_422_1200_0000_0000.BIN` | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0007/4220/index02a.html) | `PRE_E422` |


## Lenses and accessories

Names, versions and links come from a saved copy of the [joint update service page](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/), added 6 December 2026. Third-party lenses on that page are left out. None of these were download tested. Links are chosen as in the model tables. ‖ means the page states that the firmware download service was terminated.

### Micro Four Thirds

| Lens or accessory | Version | Information page | Folder and ID |
|---|---|---|---|
| M.ZUIKO DIGITAL ED 7-14mm F2.8 PRO | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1023/index01a.html) | `0004/1023` |
| M.ZUIKO DIGITAL ED 9-18mm F4.0-5.6 | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1004/index02a.html) | `0004/1004` |
| M.ZUIKO DIGITAL ED 12-40mm F2.8 PRO | 1.3 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1019/index03a.html) | `0004/1019` |
| M.ZUIKO DIGITAL ED 12-50mm F3.5-6.3 EZ | 1.4 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1010/index04a.html) | `0004/1010` |
| M.ZUIKO DIGITAL ED 12-100mm F4.0 IS PRO | 1.4 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1026/index04a.html) | `0004/1026` |
| M.ZUIKO DIGITAL ED 12-200mm F3.5-6.3 | 1.1 | [link](https://dl01.om-digitalsolutions.net/lens/1032/v1100/ENU/index01a.html) | `lens/1032` |
| M.ZUIKO DIGITAL ED 14-42mm F3.5-5.6 EZ | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1021/index02a.html) | `0004/1021` |
| M.ZUIKO DIGITAL ED 14-42mm F3.5-5.6 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1001/index01a.html) | `0004/1001` |
| M.ZUIKO DIGITAL 14-42mm F3.5-5.6 II | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1009/index01a.html) | `0004/1009` |
| M.ZUIKO DIGITAL ED 14-150mm F4.0-5.6 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1003/index01a.html) | `0004/1003` |
| M.ZUIKO DIGITAL ED 40-150mm F2.8 PRO | 1.3 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1020/index03a.html) | `0004/1020` |
| M.ZUIKO DIGITAL ED 40-150mm F4.0 PRO | 1.1 | [link](https://dl01.om-digitalsolutions.net/lens/1037/v1100/ENU/index01a.html) | `lens/1037` |
| M.ZUIKO DIGITAL ED 100-400mm F5.0-6.3 IS II | 1.1 | [link](https://dl01.om-digitalsolutions.net/lens/1035_hw0001/v1100/ENU/index01a.html) | `lens/1035_hw0001` |
| M.ZUIKO DIGITAL ED 100-400mm F5.0-6.3 IS | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1035/index01a.html) | `0004/1035` |
| M.ZUIKO DIGITAL ED 150-400mm F4.5 TC1.25x IS PRO | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1033/index01a.html) | `0004/1033` |
| M.ZUIKO DIGITAL ED 150-600mm F5.0-6.3 IS | 1.1 | [link](https://dl01.om-digitalsolutions.net/lens/1040/v1100/ENU/index01a.html) | `lens/1040` |
| M.ZUIKO DIGITAL ED 8mm F1.8 Fisheye PRO | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1025/index02a.html) | `0004/1025` |
| M.ZUIKO DIGITAL ED 12mm F2.0 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1007/index01a.html) | `0004/1007` |
| M.ZUIKO DIGITAL 17mm F1.8 II | 1.1 | [link](https://dl01.om-digitalsolutions.net/lens/1016_hw0001/v1100/ENU/index01a.html) | `lens/1016_hw0001` |
| M.ZUIKO DIGITAL 17mm F1.8 | 1.2 | [link](https://dl01.om-digitalsolutions.net/lens/1016/v1200/ENU/index02a.html) | `lens/1016` |
| M.ZUIKO DIGITAL 17mm F2.8 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1002/index01a.html) | `0004/1002` |
| M.ZUIKO DIGITAL ED 20mm F1.4 PRO | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1038/index01a.html) | `0004/1038` |
| M.ZUIKO DIGITAL ED 25mm F1.2 PRO | 1.2 | [link](https://dl01.om-digitalsolutions.net/lens/1028/v1200/ENU/index02a.html) | `lens/1028` |
| M.ZUIKO DIGITAL 25mm F1.8 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1022/index01a.html) | `0004/1022` |
| M.ZUIKO DIGITAL ED 45mm F1.2 PRO | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1030/index01a.html) | `0004/1030` |
| M.ZUIKO DIGITAL 45mm F1.8 | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1011/index02a.html) | `0004/1011` |
| M.ZUIKO DIGITAL ED 60mm F2.8 Macro | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1012/index02a.html) | `0004/1012` |
| M.ZUIKO DIGITAL ED 75mm F1.8 | 1.2 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1015/index02a.html) | `0004/1015` |
| M.ZUIKO DIGITAL ED 300mm F4.0 IS PRO | 1.6 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/1024/index06a.html) | `0004/1024` |

### Four Thirds

| Lens or accessory | Version | Information page | Folder and ID |
|---|---|---|---|
| ZUIKO DIGITAL ED 8mm F3.5 Fisheye | 1.1 ‖ | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0106/index01a.html) | `0003/0106` |
| ZUIKO DIGITAL ED 9-18mm F4.0-5.6 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0034/index01a.html) | `0003/0034` |
| ZUIKO DIGITAL ED 12-60mm F2.8-4.0 SWD | 1.2 | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed1260.html) | `0003/0031` |
| ZUIKO DIGITAL 14-54mm F2.8-3.5 | 1.1 ‖ | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0006/index01a.html) | `0003/0006` |
| ZUIKO DIGITAL 14-54mm F2.8-3.5 II | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/0035/index01a.html) | `0004/0035` |
| ZUIKO DIGITAL ED 18-180mm F3.5-6.3 | 1.2 ‖ | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0107/index02a.html) | `0003/0107` |
| ZUIKO DIGITAL 25mm F2.8 | 1.2 | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/2528.html) | `0003/0033` |
| ZUIKO DIGITAL 35mm F3.5 Macro | 1.2 ‖ | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/35.html) | `0003/0020` |
| ZUIKO DIGITAL ED 14-35mm F2.0 SWD | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0032/index01a.html) | `0003/0032` |
| ZUIKO DIGITAL ED 14-42mm F3.5-5.6 | 1.3 | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed14_42.html) | `0003/0023` |
| ZUIKO DIGITAL ED 35-100mm F2.0 | 1.2 ‖ | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed35_100.html) | `0003/0017` |
| ZUIKO DIGITAL ED 40-150mm F4.0-5.6 | 1.3 | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed40_150.html) | `0003/0024` |
| ZUIKO DIGITAL ED 50-200mm F2.8-3.5 SWD | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0030/index01a.html) | `0003/0030` |
| ZUIKO DIGITAL ED 50-200mm F2.8-3.5 | 1.1 ‖ | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0006/index01a.html) | `0003/0006` |
| ZUIKO DIGITAL ED 70-300mm F4.0-5.6 | 1.4 | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed70_300.html) | `0003/0108` |
| ZUIKO DIGITAL ED 90-250mm F2.8 | 1.2 ‖ | [link](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/lenses/ed90_250.html) | `0003/0105` |
| ZUIKO DIGITAL 40-150mm F3.5-4.5 | 1.1 | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0003/0004/index01a.html) | `0003/0004` |
| Tele Converter EC-20 | 1.1 ‖ | [link](https://dl01.om-digitalsolutions.net/ww/ud2/ENU/0004/0010/index01a.html) | `0004/0010` |

The page also lists the Extension Tube EX-25 and Tele Converter EC-14 at version 1.1, with no changelog link.

## How to update firmware via memory card

For older cameras that use SD cards, the community sheet advises a card of 32 GB or smaller. It notes that the E-P2 needs FAT32 and 32 GB or smaller.

### Cameras using a Panasonic MN103 CPU (`OLY`)

1. Prepare your camera with a fully charged battery, an SD/xD/CF card, and your newly downloaded firmware file.
2. Mount the SD/xD/CF card on your computer.
3. Create a folder named `DCOLYMP` in the root of the card.
4. Copy your downloaded firmware file to the `DCOLYMP` folder.
5. Rename the firmware to `<kind><model>9999.BIN` (for example, `E0869999.BIN` for the E-PL3).
6. Eject your card from the computer.
7. Insert the card into your camera.
8. Turn the camera on while holding OK. The focus assist light will turn on and stay on.
9. **Do not turn the camera off while the assist light is still on.**
10. Once the focus assist light starts to blink rapidly, it is safe to turn off your camera.
11. Remove your card from the camera.
12. Turn on your camera normally to check whether the firmware update succeeded.
13. If your camera turns on normally, remove the firmware file from your card to prevent accidental installation.

### Cameras using a Sanyo SX/EV series CPU (`SAN`)

1. Prepare your camera with a fully charged battery, an SD/xD/CF card, and your newly downloaded firmware file.
2. Mount the SD/xD/CF card on your computer.
3. Create a folder named `FIRMWARE` in the root of the card.
4. Copy your downloaded firmware file to the `FIRMWARE` folder.
5. Rename the firmware to `FIRMWARE.BIN`.
6. Eject your card from the computer.
7. Insert the card into your camera.
8. Turn the camera on normally.
9. Press the playback button on your camera. A screen that says "FIRMWARE VERSION" with a "YES/NO" selection will appear.
10. Select Yes. The screen will display "EXCHANGING".
11. **Do not turn off the camera during the firmware update.** The camera turns off automatically once the update is done.
12. Once the camera is off, remove the firmware file from the card, to avoid getting an update prompt every time the playback button is pressed.
13. Turn your camera on normally to check whether the firmware update succeeded.

**Special note for Sanyo-based cameras:** because the firmware must be renamed `FIRMWARE.BIN`, it is very important to check that you have the correct firmware for your camera. Unlike with MN103-based cameras, you cannot check retroactively that the file matches the camera from its model identifier.

The Sanyo CPU steps were verified with the Olympus XZ-2.

## References

- [Joint update service for Interchangeable Lens Cameras](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/firm/e1/) (OM Digital Solutions): official list of versions and changelog links for bodies and lenses. In a saved copy checked on 6 December 2026, the versions and links for the bodies it shares with this document matched.
- [Download Files: Software, Firmware, Drivers](https://support.jp.omsystem.com/en/support/imsg/digicamera/download/software/) (OM Digital Solutions): official download index. In a saved copy checked on 6 December 2026, the versions and changelog links for all 18 compacts listed (STYLUS 1, XZ, SZ, TG, VH and VR) matched this document.
- [Updating OM/Olympus firmware via memory cards](https://docs.google.com/spreadsheets/d/10vaBZZrfVLeotlAjfGy5Vo_qtelXevRkdPMBd-VN53k/edit?gid=0#gid=0) (community Google Sheet by Michael Meissner): card filenames, versions, information links and installation steps. Originally shared in [post #73 of the Mu-43 thread](https://www.mu-43.com/threads/firmware-updates-for-om-and-em-cameras-january-2023.118773/page-4#post-1709043), 22 May 2024.
- [Olympus cameras](https://camera-wiki.org/wiki/Olympus) and [Olympus Stylus µ digital cameras](https://camera-wiki.org/wiki/Olympus_Stylus_%C2%B5_digital_cameras) (Camera-wiki.org): regional names and rebrands, used for the combined model names (saved copies read on 7 December 2026).
- [Olympus/OM System unofficial firmware download](https://ofu.infinityfreeapp.com/): unofficial third-party mirror; its files seen so far keep the original naming scheme.

## Credits

- [Firmware updates for OM and EM cameras, Mu-43, page 4](https://www.mu-43.com/threads/firmware-updates-for-om-and-em-cameras-january-2023.118773/page-4#post-1727753): a related post listed in the community spreadsheet.
- [Firmware updates for OM and EM cameras, Mu-43, page 6](https://www.mu-43.com/threads/firmware-updates-for-om-and-em-cameras-january-2023.118773/page-6#post-1837553): the post the community spreadsheet gives for the Linux shell script that downloads firmware.
- **Michael Meissner** (Mu-43 forums): author of the community Google Sheet of firmware filenames, versions and links that this document draws on.
- **lightsnowdev** (lightsnowdev.com, no longer working): author of the "Olympus Updater Query" write-up on how the official updater queries the server. A copy was preserved in the Mu-43 page 4 post linked above, and the request details under Update service draw on it.
- **archivero**: provided mirrors of firmware for certain camera models, such as the E-330 and E-400, on the unofficial firmware download site.
- **Michael Selig**: author of the original Linux shell script for downloading Olympus firmware (dated February 2026 in its header).

### How the original script works

This description comes from the script itself.

1. Asks the user to choose a camera and a download folder.
2. Sends an XML request for that camera's code to the update service with `curl`, identifying itself with the user agent `Olympus`.
3. Reads the download link, filename, model name and file size from the XML reply with `xmllint`.
4. Downloads the file with `wget` and compares its size with the size in the reply.
5. Renames it to `<code>9999.BIN` for card installation.
