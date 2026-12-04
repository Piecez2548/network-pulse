"""ทดสอบ netblock.NetBlocker ด้วย scapy ปลอม (ไม่ต้องมี Npcap จริง)"""
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from netpulse import netblock  # noqa: E402


class FakeARP:
    def __init__(self, **kw):
        self.kw = kw


class FakeEther:
    def __init__(self, **kw):
        self.kw = kw

    def __truediv__(self, other):
        return ("frame", self.kw, other.kw)


class FakeConf:
    iface = "eth-fake"


def make_fake_scapy(sent):
    mod = types.ModuleType("scapy.all")
    mod.ARP = FakeARP
    mod.Ether = FakeEther
    mod.conf = FakeConf()
    mod.get_if_hwaddr = lambda iface: "11:11:11:11:11:11"
    mod.sendp = lambda pkt, verbose=False: sent.append(pkt)
    return mod


class NetBlockerTests(unittest.TestCase):
    def setUp(self):
        self.sent = []
        self.fake = make_fake_scapy(self.sent)
        sys.modules["scapy.all"] = self.fake
        sys.modules["scapy"] = types.ModuleType("scapy")
        self.addCleanup(sys.modules.pop, "scapy.all", None)
        self.addCleanup(sys.modules.pop, "scapy", None)

    def test_available_true_when_scapy_importable(self):
        # ไม่ได้ปลอม get_windows_if_list จึงอาจ raise ImportError ภายใน (ไม่ใช่ Windows) — ต้องไม่ throw
        ok, reason = netblock.available()
        self.assertTrue(ok, reason)

    def test_block_then_unblock(self):
        nb = netblock.NetBlocker(gateway_ip_fn=lambda: "192.168.1.1", arp_fn=lambda ip: "aa:aa:aa:aa:aa:aa")
        started = nb.block("de:ad:be:ef:00:01", "192.168.1.50")
        self.assertTrue(started)
        self.assertTrue(nb.is_blocked("de:ad:be:ef:00:01"))
        # เรียกซ้ำต้องไม่เริ่มอีก
        self.assertFalse(nb.block("de:ad:be:ef:00:01", "192.168.1.50"))
        import time
        time.sleep(0.05)
        self.assertGreaterEqual(len(self.sent), 2)  # ส่งไปแล้วอย่างน้อย 1 รอบ (2 แพ็กเกจ)
        stopped = nb.unblock("de:ad:be:ef:00:01")
        self.assertTrue(stopped)
        self.assertFalse(nb.is_blocked("de:ad:be:ef:00:01"))
        self.assertFalse(nb.unblock("de:ad:be:ef:00:01"))  # เลิกบล็อกซ้ำ -> False

    def test_block_without_gateway_raises(self):
        nb = netblock.NetBlocker(gateway_ip_fn=lambda: None, arp_fn=lambda ip: None)
        with self.assertRaises(RuntimeError):
            nb.block("de:ad:be:ef:00:02", "192.168.1.51")

    def test_stop_all_restores_everything(self):
        nb = netblock.NetBlocker(gateway_ip_fn=lambda: "192.168.1.1", arp_fn=lambda ip: "aa:aa:aa:aa:aa:aa")
        nb.block("de:ad:be:ef:00:03", "192.168.1.52")
        nb.stop_all()
        self.assertEqual(nb.status(), {})


if __name__ == "__main__":
    unittest.main()
