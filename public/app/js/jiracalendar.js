
function validateTime(str) {
    if (str == '' || str == null) {
        return false;
    }

    // Regex dopasowuje opcjonalne wartości: godziny (h), minuty (m) i sekundy (s) w dowolnej kolejności
    const regex = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/i;
    const match = str.trim().match(regex);

    if (!match) {
        return false;
    }

    // Pobieramy grupy dopasowania (jeśli brak, ustawiamy 0) i konwertujemy na liczby
    const hours = parseInt(match[1] || 0, 10);
    const minutes = parseInt(match[2] || 0, 10);
    const seconds = parseInt(match[3] || 0, 10);

    // Opcjonalnie: zabezpieczenie przed błędnymi wartościami (np. 70m)
    if (minutes > 59 || seconds > 59) {
        return false;
    }

    return true;
}

document.addEventListener('DOMContentLoaded', function () {
    var calendarEl = document.getElementById('calendar');
    var loadingEl = document.getElementById('loading');

    var calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'timeGridWeek',    // Widok miesiąca
        allDaySlot: false,
        timeZone: 'Europe/Warsaw',
        locale: 'pl',
        themeSystem: 'bootstrap5',
        editable: true,
        droppable: true,
        selectable: true,
        locale: 'pl',                   // Język polski
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth'
        },
        weekNumbers: true,
        dayMaxEvents: true,
        slotMinTime: "07:00:00",
        slotMaxTime: "18:00:00",
        contentHeight: 'auto',
        events: [                       // Przykładowe wydarzenia
            {
                title: 'Spotkanie projektowe',
                start: '2026-05-20'
            },
            {
                title: 'Darmowe szkolenie',
                start: '2026-05-25',
                end: '2026-05-27'
            }
        ],
        buttonText: {
            today: 'Dzisiaj',
            month: 'Miesiąc',
            day: 'Dzień',
            week: 'Tydzień'
        },
        // monthNames: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
        // monthNamesShort: ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'],
        // dayNames: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
        // dayNamesShort: ['Nie', 'Pon', 'Wto', 'Śro', 'Czw', 'Pią', 'Sob'],
        eventSources: [{
            url: '/calendar/load',
            method: 'POST',
            extraParams: { filters: JSON.stringify({}) }
        }],
        loading: function (isLoading) {
            if (isLoading) {
                loadingEl.style.display = 'block';
                document.querySelector('.loader-overlay').style.display = 'block';
                // showLoader();
            } else {
                loadingEl.style.display = 'none';
                // hideLoader();
                document.querySelector('.loader-overlay').style.display = 'none';
            }
        },
        dayHeaderDidMount: function (arg) {
            // Pobierz datę dla nagłówka
            const dateStr = arg.date.toISOString().split('T')[0]; // YYYY-MM-DD
            const htmlContent = '<div>' + arg.text + '</div>' +
                '<div class="header_summary_time header_summary_time_' + dateStr + '" style="font-weight:normal; font-size:10px; color:green;">' +
                '---' +
                '</div>';
            arg.el.innerHTML = htmlContent;
        },
        eventsSet: function (info) {
            $(".header_summary_time").html('---');
            let events = calendar.getEvents();
            // console.log('Events in view sssssssssssssss: ', events);
            // let element = document.querySelector('.fc-col-header-cell [data-date="2026-04-24"]');
            // let element = $(".header_summary_time_2026-04-24");
            //             console.log('Header element for 2026-04-24: ', element);
            let days = [];
            let times = {};
            $.each(events, function (key, event) {
                // here you can access all the properties just by typing either value.propertyName or value["propertyName"]
                // example: value.ri_idx; value.ri_startDate; value.ri_endDate;
                days.push(event.start.toISOString().substring(0, 10));
                // console.log('Event time spent: ', event.extendedProps.timeInterval);

                if (event.start && event.end) {
                    let diff = Math.abs(event.end - event.start) / (1000 * 60);
                    times[event.start.toISOString().substring(0, 10)] = (times[event.start.toISOString().substring(0, 10)] || 0) + diff;
                }
            });
            // console.log('days: ', days);
            // console.log('times: ', times);


            $.each(times, function (key, dayTime) {
                let hours = Math.floor(dayTime / 60);
                let mins = dayTime % 60;
                let timeStr = hours + 'h ' + (mins > 0 ? mins + 'm' : '');
                $(".header_summary_time_" + key).html(timeStr);
            });
        },
        select: function (info) {
            // alert('Selected: ' + info.startStr + ' to ' + info.endStr);
            $.ajax({
                url: "/worklogs/add",
                data: {
                    'worklog_started': info.startStr,
                    'worklog_ended': info.endStr
                },
                type: "POST",
                success: function (response) {
                    $('#exampleModalAdd .modal-body').html(response);
                    $('#exampleModalAdd').modal('show');
                    // info.view.calendar.refetchEvents();
                    // alert("Updated Successfully");
                    // window.location.href = base_url+"calendar/events"

                },
                error: function (response) {
                    alert("Error added worklog");
                }
            }).done(function () {
                $(this).addClass("done");
            });
            // Open form to add event in this time range
        },
        eventDrop: function (info) {
            $.ajax({
                url: "/worklogs/update",
                data: {
                    'worklog_started': info.event.start.toISOString(),
                    'worklog_ended': info.event.end.toISOString(),
                    'worklog': info.event.extendedProps.worklog,
                    'issue': info.event.extendedProps.issue,
                },
                type: "POST",
                success: function (response) {
                    swal({
                        title: "Pomyślnie przeniesiono event!",
                        text: "Event został przeniesiony!",
                        icon: "success",
                        buttons: {
                            confirm: {
                                text: "OK",
                                value: true,
                                visible: true,
                                className: "btn btn-success",
                                closeModal: true
                            }
                        }
                    });
                    info.view.calendar.refetchEvents();

                },
                error: function (response) {
                    alert("Error updating worklog");
                }
            }).done(function () {
                $(this).addClass("done");
            });
        },
        eventResize: function (info) {
            console.log(info.event);
            $.ajax({
                url: "/worklogs/update",
                data: {
                    worklog_started: info.event.start.toISOString(),
                    worklog_ended: info.event.end.toISOString(),
                    worklog: info.event.extendedProps.worklog,
                    issue: info.event.extendedProps.issue,
                },
                type: "POST",
                success: function (response) {
                    swal({
                        title: "Pomyślnie zaktualizowano czas pracy!",
                        text: "Czas pracy został zaktualizowany!",
                        icon: "success",
                        buttons: {
                            confirm: {
                                text: "OK",
                                value: true,
                                visible: true,
                                className: "btn btn-success",
                                closeModal: true
                            }
                        }
                    });
                    info.view.calendar.refetchEvents();
                },
                error: function (response) {
                    alert("Error updating worklog");
                }
            }).done(function () {
                $(this).addClass("done");
            });
        },
        eventContent: function (info) {
            let title = info.event.title;
            let icon = info.event.extendedProps.icon;
            let desc = info.event.extendedProps.description;
            let timeInterval = info.event.extendedProps.timeInterval;
            if (info.view.type != 'dayGridMonth') {
                return {
                    html: `<div class="calendar-event" title="${title} - ${desc}"><img class="issue-item-avatar" src="${icon}"/><b>${title}</b> <span class="badge text-bg-secondary rounded-pill spent-time">${timeInterval}</span><br/><div class="event-desc">${desc}</div></div>`
                };
            } else {
                return {
                    html: `<div title="${info.event.start} - ${info.event.end} ${title} - ${desc}"><b><img class="issue-item-avatar" src="${icon}"/>${title}</b> <span class="badge text-bg-secondary rounded-pill">${timeInterval}</span></div>`
                };
            }
        },
        eventClick: function (info) {
            $.ajax({
                url: "/worklogs/edit",
                data: {
                    worklog: info.event.extendedProps.worklog,
                    issue: info.event.extendedProps.issue,
                    start: info.event.extendedProps.worklog.started,
                    end: (info.event.end === undefined || info.event.end == null || info.event.end.length <= 0) ? null : info.event.end.toISOString()
                },
                type: "POST",
                success: function (response) {
                    $('#exampleModal .modal-body').html(response);
                    $('#exampleModal').modal('show');
                },
                error: function (response) {
                    console.log(response);
                    alert("Error updating worklog");
                }
            }).done(function () {
                $(this).addClass("done");
            });
        },
    });

    calendar.render();

    $('#worklogSubmitButton').on('click', function () {
        var formData = $('#worklogForm').serialize();

        if (!validateTime($('#worklogForm input[name="worklog_form_time_spent"]').val())) {
            swal("Wystąpił błąd!", 'Nieporawny format daty.', {
                icon: "error",
                buttons: {
                    confirm: {
                        className: 'btn btn-danger'
                    }
                },
            });
        } else {
            $.ajax({
                url: '/worklogs/save',
                type: 'POST',
                data: {
                    'worklog_form_start': $('#worklogForm input[name="worklog_form_start"]').val(),
                    'worklog_form_time_spent': $('#worklogForm input[name="worklog_form_time_spent"]').val(),
                    'worklog_form_message': $('#worklogForm textarea[name="worklog_form_message"]').val(),
                    'worklog_id': $('#worklogForm input[name="worklog_id"]').val(),
                    'issue_key': $('#worklogForm input[name="issue_key"]').val(),
                },
                success: function (response) {
                    $('#exampleModal').modal('hide');
                    swal({
                        title: "Pomyślnie zapisano zmiany!",
                        text: "Event został zaktualizowany!",
                        icon: "success",
                        buttons: {
                            confirm: {
                                text: "OK",
                                value: true,
                                visible: true,
                                className: "btn btn-success",
                                closeModal: true
                            }
                        }
                    });
                    calendar.refetchEvents();
                },
                error: function () {
                    swal("Wystąpił błąd!", 'Wystąpił błąd podczas zapisu zdarzenia', {
                        icon: "error",
                        buttons: {
                            confirm: {
                                className: 'btn btn-danger'
                            }
                        },
                    });
                }
            });
        }
    });

    $('#confirmDelete').on('click', function () {
        swal({
            title: 'Czy chcesz usunąć czas pracy?',
            text: "Operacja jest nieodwracalna!",
            type: 'warning',
            buttons: {
                cancel: {
                    visible: true,
                    text: 'Anuluj',
                    className: 'btn btn-danger'
                },
                confirm: {
                    text: 'Tak, usuwam',
                    className: 'btn btn-success'
                }
            }
        }).then((willDelete) => {
            if (willDelete) {
                $.ajax({
                    url: '/worklogs/delete',
                    type: 'POST',
                    data: {
                        'worklog_id': $('#worklogForm input[name="worklog_id"]').val(),
                        'issue_key': $('#worklogForm input[name="issue_key"]').val(),
                    },
                    success: function (response) {
                        $('#exampleModal').modal('hide');
                        $('#confirmDelete').modal('hide');
                        swal({
                            title: "Pomyślnie usunięto event!",
                            text: "Czas pracy został usunięty!",
                            icon: "success",
                            buttons: {
                                confirm: {
                                    text: "OK",
                                    value: true,
                                    visible: true,
                                    className: "btn btn-success",
                                    closeModal: true
                                }
                            }
                        });
                        calendar.refetchEvents();
                    },
                    error: function () {
                        alert('Error deleting worklog.');
                    }
                });

            } else {
                swal("Anulowano usunięcie zdarzenia", {
                    buttons: {
                        confirm: {
                            className: 'btn btn-success'
                        }
                    }
                });
            }
        });

    });

    $('#goToJiraIssue').on('click', function (event) {
        event.preventDefault();
        var url = 'https://tuzubezpieczenia.atlassian.net/browse/' + $('#worklogForm input[name="issue_key"]').val();
        window.open(url, '_blank')
    });

    $('#copyToNextDay').on('click', function (event) {
        event.preventDefault();
        let date = new Date($('#worklogForm input[name="worklog_form_start"]').val());
        // console.log(date);
        date.setDate(date.getDate() + 1);
        $.ajax({
            url: '/worklogs/save-add',
            type: 'POST',
            data: {
                'worklog_add_form_issue_key': $('#worklogForm input[name="issue_key"]').val(),
                'worklog_add_form_start': date.toISOString().substring(0, 10) + 'T' + $('#worklogForm input[name="worklog_form_start"]').val().substring(11),
                'worklog_add_form_time_spent': $('#worklogForm input[name="worklog_form_time_spent"]').val(),
                'worklog_add_form_message': $('#worklogForm textarea[name="worklog_form_message"]').val(),
            },
            success: function (response) {
                $('#exampleModalAdd').modal('hide');

                swal({
                    title: "Pomyślnie utworzono event kolejnego dnia!",
                    text: "Event został skopiowany!",
                    icon: "success",
                    buttons: {
                        confirm: {
                            text: "OK",
                            value: true,
                            visible: true,
                            className: "btn btn-success",
                            closeModal: true
                        }
                    }
                });
                calendar.refetchEvents();
            },
            error: function () {
                alert('Error adding worklog.');
            }
        });
    });

    $('#worklogAddSubmitButton').on('click', function () {
        var formData = $('#worklogFormAdd').serialize();

        if ($('#worklogFormAdd select[name="worklog_add_form_issue_key"]').val() == '') {
            swal("Wystąpił błąd!", 'Musisz wybrać zadanie', {
                icon: "error",
                buttons: {
                    confirm: {
                        className: 'btn btn-danger'
                    }
                },
            });
        } else if (!validateTime($('#worklogFormAdd input[name="worklog_add_form_time_spent"]').val())) {
            swal("Wystąpił błąd!", 'Nieporawny format daty.', {
                icon: "error",
                buttons: {
                    confirm: {
                        className: 'btn btn-danger'
                    }
                },
            });
        } else {
            $.ajax({
                url: '/worklogs/save-add',
                type: 'POST',
                data: {
                    'worklog_add_form_issue_key': $('#worklogFormAdd select[name="worklog_add_form_issue_key"]').val(),
                    'worklog_add_form_start': $('#worklogFormAdd input[name="worklog_add_form_start"]').val(),
                    'worklog_add_form_time_spent': $('#worklogFormAdd input[name="worklog_add_form_time_spent"]').val(),
                    'worklog_add_form_message': $('#worklogFormAdd textarea[name="worklog_add_form_message"]').val(),
                },
                success: function (response) {
                    $('#exampleModalAdd').modal('hide');
                    swal({
                        title: "Pomyślnie dodano czas pracy!",
                        text: "Czas pracy został dodany!",
                        icon: "success",
                        buttons: {
                            confirm: {
                                text: "OK",
                                value: true,
                                visible: true,
                                className: "btn btn-success",
                                closeModal: true
                            }
                        }
                    });
                    calendar.refetchEvents();
                },
                error: function (xhr, status, error) {
                    swal("Wystąpił błąd!", 'Wystąpił błąd podczas dodawania zdarzenia', {
                        icon: "error",
                        buttons: {
                            confirm: {
                                className: 'btn btn-danger'
                            }
                        },
                    });
                }
            });
        }


    });

});



