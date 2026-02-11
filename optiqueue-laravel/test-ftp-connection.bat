@echo off
echo 🔌 FTP Connection Test for Hostinger
echo.
echo This will test basic FTP connectivity.
echo You'll need your Hostinger FTP credentials.
echo.

set /p ftp_host="Enter FTP Host (e.g., ftp.yourdomain.com): "
set /p ftp_user="Enter FTP Username: "
echo.
echo ⚠️  Note: Password won't be visible while typing
set /p ftp_pass="Enter FTP Password: "

echo.
echo 🧪 Testing FTP connection to %ftp_host%...
echo.

REM Create a temporary FTP script
echo open %ftp_host% > ftp_test.txt
echo user %ftp_user% %ftp_pass% >> ftp_test.txt
echo pwd >> ftp_test.txt
echo ls >> ftp_test.txt
echo quit >> ftp_test.txt

REM Run FTP test
ftp -n -s:ftp_test.txt

REM Clean up
del ftp_test.txt 2>nul

echo.
echo ✅ FTP test complete!
echo.
echo If connection failed, check:
echo 1. FTP credentials are correct
echo 2. Hostinger FTP is enabled
echo 3. No firewall blocking FTP
echo 4. Try FTP over TLS if available
echo.
pause