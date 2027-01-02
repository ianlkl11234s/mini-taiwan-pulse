import pytest
import comparison_inputs as inputs

def test_registered_source_with_other_content_is_rejected(tmp_path):
 (tmp_path/'township_density_114.csv').write_text('別版資料')
 with pytest.raises(ValueError,match='登記的版本不同'):inputs.source('density',tmp_path)

def test_missing_source_says_what_and_where(tmp_path,monkeypatch):
 def offline(*_,**__):raise OSError('offline')
 monkeypatch.setattr(inputs,'urlopen',offline)
 with pytest.raises(FileNotFoundError,match='缺少來源 manifest.*source-manifest.json.*data.itsmigu.com'):inputs.source('manifest',tmp_path)
 with pytest.raises(FileNotFoundError,match='缺少邊界檔'):inputs.require(tmp_path/'none.geojson','邊界檔')
 assert not list(tmp_path.iterdir()) # 失敗不留半個檔
